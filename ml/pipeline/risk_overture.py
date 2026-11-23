"""Risk distances from Overture Maps instead of the public Overpass servers.

Same scoring as pipeline.risk, but buildings and surface water come from an
Overture Maps release (OpenStreetMap plus Microsoft and Google building
footprints), read straight from its open S3 bucket with DuckDB. Only the
bounding box of the sheets asked for is read. Used for dense cities, where
Overpass answers too slowly.

    python -m pipeline.risk_overture los-angeles
"""

from __future__ import annotations

import json
import sys

import duckdb
import numpy as np
from shapely import wkb
from shapely.strtree import STRtree
from sklearn.neighbors import KDTree

from pipeline.config import OUT, SHEETS
from pipeline.risk import score
from pipeline.run import utm

RELEASE = "2026-11-18.0"
BASE = f"s3://overturemaps-us-west-2/release/{RELEASE}"


def main(region: str) -> None:
    sheets = [s for s in SHEETS if s["region"] == region]
    ids = {s["id"] for s in sheets}
    review = json.loads((OUT / "review.json").read_text())
    dets = [d for d in json.loads((OUT / "detections.json").read_text()) if not d["matched"] and d["sheet"] in ids and d["id"] not in review]
    w = min(s["bbox"][0] for s in sheets) - 0.01
    s_ = min(s["bbox"][1] for s in sheets) - 0.01
    e = max(s["bbox"][2] for s in sheets) + 0.01
    n = max(s["bbox"][3] for s in sheets) + 0.01
    box = f"bbox.xmin > {w} AND bbox.xmax < {e} AND bbox.ymin > {s_} AND bbox.ymax < {n}"

    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
    print(f"overture {RELEASE}: buildings in {region}", flush=True)
    b = np.array(
        con.execute(f"SELECT (bbox.xmin + bbox.xmax) / 2, (bbox.ymin + bbox.ymax) / 2 FROM read_parquet('{BASE}/theme=buildings/type=building/*') WHERE {box}").fetchall()
    )
    print(f"  {len(b):,} buildings", flush=True)
    water_rows = con.execute(
        f"SELECT geometry FROM read_parquet('{BASE}/theme=base/type=water/*') WHERE {box} AND subtype <> 'ocean'"
    ).fetchall()
    print(f"  {len(water_rows):,} water features", flush=True)

    pts = utm(np.array([d["lon"] for d in dets]), np.array([d["lat"] for d in dets]))
    building_m = KDTree(utm(b[:, 0], b[:, 1])).query(pts, k=1)[0][:, 0] if len(b) else np.full(len(dets), 5000.0)

    # water: project each geometry's vertices into the same metric frame, then nearest geometry
    from pyproj import Transformer
    from shapely.ops import transform

    to_m = Transformer.from_crs("EPSG:4326", "EPSG:32611", always_xy=True).transform
    geoms = [transform(to_m, wkb.loads(bytes(g))) for (g,) in water_rows]
    water_m = np.full(len(dets), 5000.0)
    if geoms:
        from shapely.geometry import Point

        tree = STRtree(geoms)
        for i, (x, y) in enumerate(pts):
            p = Point(x, y)
            j = tree.nearest(p)
            water_m[i] = geoms[j].distance(p)

    risk_path = OUT / "risk.json"
    risk = json.loads(risk_path.read_text()) if risk_path.exists() else {}
    for d, bm, wm in zip(dets, building_m, water_m):
        reg = (d.get("nearest_registry") or {}).get("distance_m") or 500.0
        sc, factors = score(d["confidence"], reg, float(bm), float(wm))
        risk[d["id"]] = {"score": sc, "factors": factors, "building_m": round(float(bm), 1), "water_m": round(float(wm), 1), "source": f"Overture Maps {RELEASE}"}
    risk_path.write_text(json.dumps(risk))
    scores = np.array([risk[d["id"]]["score"] for d in dets])
    print(f"risk: {len(dets)} {region} candidates, median {np.median(scores):.0f}, top {scores.max()}")


if __name__ == "__main__":
    main(sys.argv[1])
