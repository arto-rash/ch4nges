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
import time

import numpy as np
import requests
from sklearn.neighbors import KDTree

from pipeline.config import DATA, OUT, SHEETS
from pipeline.run import utm

OVERPASS = "https://overpass-api.de/api/interpreter"
CACHE = DATA / "osm.json"


ENDPOINTS = ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", OVERPASS, "https://overpass.kumi.systems/api/interpreter"]


def _query(clauses: str) -> list[dict]:
    query = f"[out:json][timeout:120];({clauses});out center qt;"
    last: Exception | None = None
    for attempt in range(8):
        url = ENDPOINTS[attempt % len(ENDPOINTS)]
        try:
            r = requests.post(url, data={"data": query}, timeout=180, headers={"User-Agent": "ch4nges-prototype/0.1"})
            r.raise_for_status()
            return r.json()["elements"]
        except Exception as exc:  # busy public servers answer 429/502/504; wait and try the next one
            last = exc
            time.sleep(8 * (attempt + 1))
    raise RuntimeError(f"Overpass failed: {last}")


def fetch_osm(points: list[tuple[float, float]]) -> dict:
    """Buildings within 600 m and water within 1 km of each candidate, a few candidates per query.

    Whole-sheet queries time out over Bakersfield; small radius queries do not.
    Water ways come back as their centre plus geometry for distance. The cache
    remembers which points were asked, so new sheets only query their own candidates."""
    key = lambda lon, lat: f"{lon:.4f},{lat:.4f}"  # noqa: E731
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {"elements": []}
    if "points" not in cache:
        # older cache: it covered the Kern County candidates only
        cache["points"] = [key(lon, lat) for lon, lat in points if -119.8 < lon < -118.8 and 34.9 < lat < 35.7] if cache["elements"] else []
    done = set(cache["points"])
    elements: list[dict] = cache["elements"]
    seen: set[tuple[str, int]] = {(e["type"], e["id"]) for e in elements}
    todo = [(lon, lat) for lon, lat in points if key(lon, lat) not in done]
    batch = 8
    def near(chunk, radius):
        return "".join(f'way["building"](around:{radius},{lat},{lon});node["building"](around:{radius},{lat},{lon});' for lon, lat in chunk)

    def add(els):
        for el in els:
            k = (el["type"], el["id"])
            if k not in seen:
                seen.add(k)
                elements.append(el)

    for i in range(0, len(todo), batch):
        chunk = todo[i : i + batch]
        # Dense cities return thousands of buildings at 600 m, so ask close first and
        # widen only where nothing is close. The score stops caring past 500 m.
        close = _query(near(chunk, 150))
        add(close)
        found = np.array([[c["lon"], c["lat"]] for e in close if (c := e.get("center") or ({"lat": e["lat"], "lon": e["lon"]} if "lat" in e else None))]) if close else np.empty((0, 2))
        far = [(lon, lat) for lon, lat in chunk if not len(found) or (np.hypot((found[:, 0] - lon) * 91_000, (found[:, 1] - lat) * 111_000).min() > 150)]
        if far:
            add(_query(near(far, 500)))
        # water counts only within 300 m
        w = "".join(
            f'way["waterway"~"river|canal|stream|ditch|drain"](around:300,{lat},{lon});way["natural"="water"](around:300,{lat},{lon});'
            for lon, lat in chunk
        )
        add(_query_geom(w))
        done.update(key(lon, lat) for lon, lat in chunk)
        CACHE.write_text(json.dumps({"points": sorted(done), "elements": elements}))
        print(f"osm: {min(i + batch, len(todo))}/{len(todo)} new candidates, {len(elements)} features", flush=True)
    return {"elements": elements}


def _query_geom(clauses: str) -> list[dict]:
    query = f"[out:json][timeout:120];({clauses});out geom qt;"
    last: Exception | None = None
    for attempt in range(8):
        url = ENDPOINTS[attempt % len(ENDPOINTS)]
        try:
            r = requests.post(url, data={"data": query}, timeout=180, headers={"User-Agent": "ch4nges-prototype/0.1"})
            r.raise_for_status()
            return r.json()["elements"]
        except Exception as exc:
            last = exc
            time.sleep(8 * (attempt + 1))
    raise RuntimeError(f"Overpass failed: {last}")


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


def main(region: str | None = None) -> None:
    # Leads checked by eye and ruled out (review.json) need no risk score.
    review_file = OUT / "review.json"
    dismissed = set(json.loads(review_file.read_text())) if review_file.exists() else set()
    sheets = {sh["id"] for sh in SHEETS if region is None or sh["region"] == region}
    dets = [d for d in json.loads((OUT / "detections.json").read_text()) if not d["matched"] and d["id"] not in dismissed and d["sheet"] in sheets]
    bbox = (
        min(s["bbox"][0] for s in SHEETS) - 0.01,
        min(s["bbox"][1] for s in SHEETS) - 0.01,
        max(s["bbox"][2] for s in SHEETS) + 0.01,
        max(s["bbox"][3] for s in SHEETS) + 0.01,
    )
    osm = fetch_osm([(d["lon"], d["lat"]) for d in dets])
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
    # merge, so scoring one region keeps the others
    merged = json.loads((OUT / "risk.json").read_text()) if (OUT / "risk.json").exists() else {}
    merged.update(out)
    (OUT / "risk.json").write_text(json.dumps(merged))
    scores = np.array([v["score"] for v in out.values()])
    print(f"risk: {len(out)} candidates, median {np.median(scores):.0f}, top {scores.max()}")


if __name__ == "__main__":
    import sys

    main(sys.argv[1] if len(sys.argv) > 1 else None)
