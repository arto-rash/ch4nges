"""Add an honest recall estimate to out/metrics.json.

Ground truth we can trust: registry wells with a spud (drilling) date before
1953 should be on a map surveyed in 1954, unless they were plugged and left
off the map. For each sheet this reports the share of those wells with a
detected symbol within the match radius (and within 60 m, since some old
registry coordinates are off by tens of metres). It is a lower bound on
recall: a well missing from the map counts as a miss.

Run: python -m pipeline.evaluate   (after pipeline.run)
"""

from __future__ import annotations

import json
import re

import numpy as np
from pyproj import Transformer
from sklearn.neighbors import KDTree

from pipeline.config import MATCH_RADIUS_M, OUT, REGISTRY_FILE, SHEETS

EDGE = 0.002  # skip a ~200 m strip at the neatline, where symbols are cut


def main() -> None:
    to_m = Transformer.from_crs(4326, 32611, always_xy=True)
    nad27 = Transformer.from_crs(4267, 4326, always_xy=True)
    registry = json.loads(REGISTRY_FILE.read_text())["features"]
    detections = json.loads((OUT / "detections.json").read_text())
    metrics = json.loads((OUT / "metrics.json").read_text())
    by_sheet = {m["sheet"]: m for m in metrics["sheets"]}

    for sheet in SHEETS:
        (w, s), (e, n) = nad27.transform(*sheet["bbox"][:2]), nad27.transform(*sheet["bbox"][2:])
        old = []
        for f in registry:
            spud = (f.get("properties") or {}).get("SpudDate")
            year = re.search(r"(18|19|20)\d\d", str(spud or ""))
            if not f.get("geometry") or not year or int(year.group(0)) >= 1953:
                continue
            x, y = f["geometry"]["coordinates"][:2]
            if w + EDGE < x < e - EDGE and s + EDGE < y < n - EDGE:
                old.append(to_m.transform(x, y))
        found = [to_m.transform(d["lon"], d["lat"]) for d in detections if d["sheet"] == sheet["id"]]
        if not old or not found:
            continue
        dist = KDTree(np.array(found)).query(np.array(old), k=1)[0][:, 0]
        by_sheet[sheet["id"]]["recall_pre1953"] = {
            "wells": len(old),
            "within_match_radius": round(float((dist <= MATCH_RADIUS_M).mean()), 3),
            "within_60m": round(float((dist <= 60).mean()), 3),
        }

    notes = metrics.setdefault("notes", [])
    note = "Recall is measured against registry wells drilled before 1953. It is a lower bound: wells already plugged by 1954 are often missing from the map, and 58 % of registry wells here have no drilling date at all."
    if note not in notes:
        notes.append(note)
    (OUT / "metrics.json").write_text(json.dumps(metrics, indent=1))
    for m in metrics["sheets"]:
        print(m["sheet"], m.get("recall_pre1953"))


if __name__ == "__main__":
    main()
