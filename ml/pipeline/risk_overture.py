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

RELEASE = "2026-11-18.0"
BASE = f"s3://overturemaps-us-west-2/release/{RELEASE}"


def cluster_boxes(boxes: list[tuple[float, float, float, float]]) -> list[tuple[float, float, float, float]]:
    """Merge boxes whose union is not much bigger than the boxes themselves."""
    area = lambda b: (b[2] - b[0]) * (b[3] - b[1])  # noqa: E731
    out = list(boxes)
    merged = True
    while merged:
        merged = False
        for i in range(len(out)):
            for j in range(i + 1, len(out)):
                a, c = out[i], out[j]
                u = (min(a[0], c[0]), min(a[1], c[1]), max(a[2], c[2]), max(a[3], c[3]))
                if area(u) <= 1.6 * (area(a) + area(c)):
                    out[i] = u
                    del out[j]
                    merged = True
                    break
            if merged:
                break
    return out


_CON = None


def connection():
    """One DuckDB connection for every region: Parquet footers are read once and cached."""
    global _CON
    if _CON is None:
        _CON = duckdb.connect()
        _CON.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; SET enable_object_cache=true; SET enable_http_metadata_cache=true;")
    return _CON


def main(region: str) -> None:
    sheets = [s for s in SHEETS if s["region"] == region]
    ids = {s["id"] for s in sheets}
    review = json.loads((OUT / "review.json").read_text())
    risk_path = OUT / "risk.json"
    risk = json.loads(risk_path.read_text()) if risk_path.exists() else {}
    every = [d for d in json.loads((OUT / "detections.json").read_text()) if not d["matched"] and d["sheet"] in ids and d["id"] not in review]
    # only leads without an Overture score yet; each needs ~600 m of context around it
    dets = [d for d in every if "source" not in risk.get(d["id"], {})]
    if not dets:
        print(f"risk: {len(every)} {region} candidates, all scored already")
        return
    w = min(s["bbox"][0] for s in sheets) - 0.01
    e = max(s["bbox"][2] for s in sheets) + 0.01
    # Neighbouring sheets share one box; distant ones (Texas spans hundreds of
    # kilometres) get their own. Plain range filters let DuckDB skip most files.
    boxes = cluster_boxes([(d["lon"] - 0.008, d["lat"] - 0.006, d["lon"] + 0.008, d["lat"] + 0.006) for d in dets])
    print(f"  {len(dets)} leads to score, {len(boxes)} query boxes", flush=True)
    con = connection()
    print(f"overture {RELEASE}: buildings in {region}", flush=True)
    rows, water_rows = [], []
    for x0, y0, x1, y1 in boxes:
        rng = f"bbox.xmin > {x0} AND bbox.xmax < {x1} AND bbox.ymin > {y0} AND bbox.ymax < {y1}"
        rows += con.execute(f"SELECT (bbox.xmin + bbox.xmax) / 2, (bbox.ymin + bbox.ymax) / 2 FROM read_parquet('{BASE}/theme=buildings/type=building/*') WHERE {rng}").fetchall()
        water_rows += con.execute(f"SELECT geometry FROM read_parquet('{BASE}/theme=base/type=water/*') WHERE {rng} AND subtype <> 'ocean'").fetchall()
    b = np.array(rows) if rows else np.zeros((0, 2))
    print(f"  {len(b):,} buildings", flush=True)
    print(f"  {len(water_rows):,} water features", flush=True)

    # metres in the region's own UTM zone (California's zone would distort Texas or Ohio)
    lon0 = (w + e) / 2
    epsg = 32600 + int((lon0 + 180) // 6) + 1
    from pyproj import Transformer

    proj = Transformer.from_crs("EPSG:4326", f"EPSG:{epsg}", always_xy=True)
    to_xy = lambda lons, lats: np.column_stack(proj.transform(lons, lats))  # noqa: E731
    pts = to_xy(np.array([d["lon"] for d in dets]), np.array([d["lat"] for d in dets]))
    building_m = KDTree(to_xy(b[:, 0], b[:, 1])).query(pts, k=1)[0][:, 0] if len(b) else np.full(len(dets), 5000.0)

    # water: project each geometry's vertices into the same metric frame, then nearest geometry
    from pyproj import Transformer
    from shapely.ops import transform

    to_m = proj.transform
    geoms = [transform(to_m, wkb.loads(bytes(g))) for (g,) in water_rows]
    water_m = np.full(len(dets), 5000.0)
    if geoms:
        from shapely.geometry import Point

        tree = STRtree(geoms)
        for i, (x, y) in enumerate(pts):
            p = Point(x, y)
            j = tree.nearest(p)
            water_m[i] = geoms[j].distance(p)

    for d, bm, wm in zip(dets, building_m, water_m):
        reg = (d.get("nearest_registry") or {}).get("distance_m") or 500.0
        sc, factors = score(d["confidence"], reg, float(bm), float(wm))
        risk[d["id"]] = {"score": sc, "factors": factors, "building_m": round(float(bm), 1), "water_m": round(float(wm), 1), "source": f"Overture Maps {RELEASE}"}
    risk_path.write_text(json.dumps(risk))
    scores = np.array([risk[d["id"]]["score"] for d in every])
    print(f"risk: {len(every)} {region} candidates ({len(dets)} newly scored), median {np.median(scores):.0f}, top {scores.max()}")


if __name__ == "__main__":
    for r in sys.argv[1:]:
        main(r)
