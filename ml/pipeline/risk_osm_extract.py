"""Risk distances from a Geofabrik OpenStreetMap state extract (shapefiles).

Same scoring as pipeline.risk, for regions where the public Overpass servers and
the Overture bucket are too slow: buildings, water areas and waterways are read
from the state's free shapefile extract, keeping only features near the leads.

    python -m pipeline.risk_osm_extract oklahoma oklahoma
    (region slug, Geofabrik state name; extract unpacked in data/geofabrik/<state>/)
"""

from __future__ import annotations

import json
import sys

import numpy as np
import shapefile
from pyproj import Transformer
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree
from sklearn.neighbors import KDTree

from pipeline.config import DATA, OUT, SHEETS
from pipeline.risk import score

PAD = 0.008  # degrees around each lead, about 700 m


def near(bbox, boxes) -> bool:
    x0, y0, x1, y1 = bbox
    return any(x1 >= b[0] and x0 <= b[2] and y1 >= b[1] and y0 <= b[3] for b in boxes)


def main(region: str, state: str) -> None:
    ids = {s["id"] for s in SHEETS if s["region"] == region}
    review = json.loads((OUT / "review.json").read_text())
    risk_path = OUT / "risk.json"
    risk = json.loads(risk_path.read_text()) if risk_path.exists() else {}
    every = [d for d in json.loads((OUT / "detections.json").read_text()) if not d["matched"] and d["sheet"] in ids and d["id"] not in review]
    dets = [d for d in every if d["id"] not in risk]
    if not dets:
        print(f"risk: {len(every)} {region} candidates, all scored already")
        return
    boxes = [(d["lon"] - PAD, d["lat"] - PAD, d["lon"] + PAD, d["lat"] + PAD) for d in dets]
    folder = DATA / "geofabrik" / state

    centres = []
    with shapefile.Reader(str(folder / "gis_osm_buildings_a_free_1")) as r:
        for sh in r.iterShapes():
            if near(sh.bbox, boxes):
                centres.append(((sh.bbox[0] + sh.bbox[2]) / 2, (sh.bbox[1] + sh.bbox[3]) / 2))
    water = []
    for layer in ("gis_osm_water_a_free_1", "gis_osm_waterways_free_1"):
        with shapefile.Reader(str(folder / layer)) as r:
            for sh in r.iterShapes():
                if sh.points and near(sh.bbox, boxes):
                    water.append(shape(sh.__geo_interface__))
    print(f"  {region}: {len(dets)} leads, {len(centres):,} buildings and {len(water):,} water features nearby", flush=True)

    lon0 = sum(d["lon"] for d in dets) / len(dets)
    proj = Transformer.from_crs("EPSG:4326", f"EPSG:{32600 + int((lon0 + 180) // 6) + 1}", always_xy=True)
    pts = np.column_stack(proj.transform([d["lon"] for d in dets], [d["lat"] for d in dets]))
    if centres:
        c = np.array(centres)
        building_m = KDTree(np.column_stack(proj.transform(c[:, 0], c[:, 1]))).query(pts, k=1)[0][:, 0]
    else:
        building_m = np.full(len(dets), 5000.0)
    water_m = np.full(len(dets), 5000.0)
    if water:
        geoms = [transform(proj.transform, g) for g in water]
        tree = STRtree(geoms)
        for i, (x, y) in enumerate(pts):
            p = Point(x, y)
            water_m[i] = geoms[tree.nearest(p)].distance(p)

    for d, bm, wm in zip(dets, building_m, water_m):
        reg = (d.get("nearest_registry") or {}).get("distance_m") or 500.0
        sc, factors = score(d["confidence"], reg, float(bm), float(wm))
        risk[d["id"]] = {"score": sc, "factors": factors, "building_m": round(float(bm), 1), "water_m": round(float(wm), 1), "source": f"OpenStreetMap, Geofabrik {state} extract"}
    risk_path.write_text(json.dumps(risk))
    scores = np.array([risk[d["id"]]["score"] for d in every])
    print(f"risk: {len(every)} {region} candidates ({len(dets)} newly scored), median {np.median(scores):.0f}, top {scores.max()}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
