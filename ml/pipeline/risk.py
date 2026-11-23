"""Rank candidate wells for site visits.

A forgotten well matters more when people live next to it or when it can
reach water. For each unmatched detection this finds the nearest building and
the nearest surface water in today's OpenStreetMap, and adds the detector's
confidence and the distance to the nearest registered well (the further away,
the more likely the well is truly undocumented).

Scoring (0 to 100), the same as AbsheronDemoSeeder::risk in the API:
  detector confidence     up to 25 points
  nearest registry well   25 points at 150 m or more, scaled from 40 m
  nearest building        30 under 100 m, 20 under 250 m, 10 under 500 m
  nearest surface water   20 under 100 m, 10 under 300 m

Run: python -m pipeline.risk   (after pipeline.run)
Output: out/risk.json, keyed by detection id
"""

from __future__ import annotations

import json

import numpy as np
import requests
from sklearn.neighbors import KDTree

from pipeline.config import DATA, OUT, SHEETS
from pipeline.run import utm

OVERPASS = "https://overpass-api.de/api/interpreter"
CACHE = DATA / "osm.json"


def fetch_osm(bbox: tuple[float, float, float, float]) -> dict:
    if CACHE.exists():
        return json.loads(CACHE.read_text())
    west, south, east, north = bbox
    box = f"{south},{west},{north},{east}"
    query = f"""
    [out:json][timeout:180];
    (way["building"]({box}); node["building"]({box}););
    out center qt;
    (way["waterway"~"river|canal|stream|ditch|drain"]({box}); way["natural"="water"]({box}); way["water"]({box}););
    out geom qt;
    """
    response = requests.post(OVERPASS, data={"data": query}, timeout=240, headers={"User-Agent": "ch4nges-prototype/0.1"})
    response.raise_for_status()
    data = response.json()
    CACHE.write_text(json.dumps(data))
    return data


def densify(geometry: list[dict], step_m: float = 15.0) -> list[tuple[float, float]]:
    """Points along a line every ~15 m so a nearest-point search approximates distance to the line."""
    pts: list[tuple[float, float]] = []
    for a, b in zip(geometry, geometry[1:]):
        lat0, lon0, lat1, lon1 = a["lat"], a["lon"], b["lat"], b["lon"]
        dist = np.hypot((lat1 - lat0) * 111_000, (lon1 - lon0) * 111_000 * np.cos(np.radians(lat0)))
        n = max(1, int(dist // step_m))
        for i in range(n):
            f = i / n
            pts.append((lon0 + (lon1 - lon0) * f, lat0 + (lat1 - lat0) * f))
    if geometry:
        pts.append((geometry[-1]["lon"], geometry[-1]["lat"]))
    return pts


def score(confidence: float, registry_m: float, building_m: float, water_m: float) -> tuple[int, list[dict]]:
    det = round(25 * confidence)
    undoc = 25 if registry_m >= 150 else round(25 * max(0.0, (registry_m - 40) / 110))
    b = 30 if building_m < 100 else 20 if building_m < 250 else 10 if building_m < 500 else 0
    w = 20 if water_m < 100 else 10 if water_m < 300 else 0
    factors = [
        {"key": "detection", "label": "Detector confidence", "value": f"{round(confidence * 100)} %", "points": det},
        {"key": "registry", "label": "Nearest registered well", "value": "none within 500 m" if registry_m >= 500 else f"{round(registry_m)} m", "points": undoc},
        {"key": "building", "label": "Nearest building", "value": f"{round(building_m)} m", "points": b},
        {"key": "water", "label": "Nearest surface water", "value": f"{round(water_m)} m", "points": w},
    ]
    return min(100, det + undoc + b + w), factors


def main() -> None:
    dets = [d for d in json.loads((OUT / "detections.json").read_text()) if not d["matched"]]
    bbox = (
        min(s["bbox"][0] for s in SHEETS) - 0.01,
        min(s["bbox"][1] for s in SHEETS) - 0.01,
        max(s["bbox"][2] for s in SHEETS) + 0.01,
        max(s["bbox"][3] for s in SHEETS) + 0.01,
    )
    osm = fetch_osm(bbox)
    buildings, water = [], []
    for el in osm["elements"]:
        tags = el.get("tags", {})
        if "building" in tags:
            c = el.get("center") or {"lat": el.get("lat"), "lon": el.get("lon")}
            if c["lat"] is not None:
                buildings.append((c["lon"], c["lat"]))
        elif "geometry" in el:
            water.extend(densify(el["geometry"]))
    print(f"osm: {len(buildings)} buildings, {len(water)} water points")

    pts = utm(np.array([d["lon"] for d in dets]), np.array([d["lat"] for d in dets]))
    def nearest(points: list[tuple[float, float]]) -> np.ndarray:
        if not points:
            return np.full(len(dets), 5000.0)
        arr = np.array(points)
        tree = KDTree(utm(arr[:, 0], arr[:, 1]))
        return tree.query(pts, k=1)[0][:, 0]

    b_m, w_m = nearest(buildings), nearest(water)
    out = {}
    for d, bm, wm in zip(dets, b_m, w_m):
        reg = (d.get("nearest_registry") or {}).get("distance_m") or 500.0
        s, factors = score(d["confidence"], reg, float(bm), float(wm))
        out[d["id"]] = {"score": s, "factors": factors, "building_m": round(float(bm), 1), "water_m": round(float(wm), 1)}
    (OUT / "risk.json").write_text(json.dumps(out))
    scores = np.array([v["score"] for v in out.values()])
    print(f"risk: {len(out)} candidates, median {np.median(scores):.0f}, top {scores.max()}")


if __name__ == "__main__":
    main()
