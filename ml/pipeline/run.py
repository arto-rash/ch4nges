"""Run the full map pipeline: overlays, detection, classification, scoring.

Run: python -m pipeline.run   (after python -m pipeline.fetch)

Outputs in ml/out/:
  sheets/<id>.jpg     sheet warped to Web Mercator and clipped to its neatline
  sheets.json         sheet metadata and lon/lat bounds for the map overlay
  detections.json     every detected well symbol with confidence and registry match
  registry.json       registry wells inside the sheets, slimmed for the app
  metrics.json        honest summary numbers per sheet
"""

from __future__ import annotations

import hashlib
import json
import math
import random
from pathlib import Path

import numpy as np
import rasterio
from rasterio.warp import Resampling, calculate_default_transform, reproject, transform, transform_bounds
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import cross_val_score
from sklearn.neighbors import BallTree, KDTree

EARTH_M = 6_371_008.8

from pipeline.config import DATA, MATCH_RADIUS_M, OUT, REGISTRY_FILE, SHEETS, SHEETS_DIR
from pipeline.detect import Candidate, black_ink, find_candidates, patch_features

TILE = 2048
OVERLAP = 40
MAX_OVERLAY_PX = 4096
random.seed(11)
np.random.seed(11)


def utm(lons: np.ndarray, lats: np.ndarray) -> np.ndarray:
    """Project lon/lat to UTM zone 11N metres so distances are in metres."""
    xs, ys = transform("EPSG:4326", "EPSG:32611", list(lons), list(lats))
    return np.column_stack([xs, ys])


def make_overlay(sheet: dict) -> dict:
    """Warp the scan to Web Mercator, clipped to the quadrangle neatline.

    The neatline corners are NAD27 coordinates (the sheet's datum), so they are
    moved to WGS84 first; in Kern County that shift is about 84 m.
    """
    src_path = SHEETS_DIR / f"{sheet['id']}.tif"
    with rasterio.open(src_path) as src:
        dst_bounds = transform_bounds("EPSG:4267", "EPSG:3857", *sheet["bbox"])
        west, south, east, north = (round(v, 6) for v in transform_bounds("EPSG:3857", "EPSG:4326", *dst_bounds))
        width_m = dst_bounds[2] - dst_bounds[0]
        height_m = dst_bounds[3] - dst_bounds[1]
        scale = max(width_m, height_m) / MAX_OVERLAY_PX
        width, height = int(width_m / scale), int(height_m / scale)
        dst_transform = rasterio.transform.from_bounds(*dst_bounds, width, height)
        data = np.zeros((3, height, width), dtype=np.uint8)
        for band in range(3):
            reproject(
                source=rasterio.band(src, band + 1),
                destination=data[band],
                src_transform=src.transform,
                src_crs=src.crs,
                dst_transform=dst_transform,
                dst_crs="EPSG:3857",
                resampling=Resampling.lanczos,
            )
    from PIL import Image

    (OUT / "sheets").mkdir(parents=True, exist_ok=True)
    Image.fromarray(data.transpose(1, 2, 0)).save(OUT / "sheets" / f"{sheet['id']}.jpg", quality=86)
    return {
        "id": sheet["id"],
        "region": sheet["region"],
        "name": sheet["name"],
        "year": sheet["year"],
        "scale": sheet["scale"],
        "bounds": [west, south, east, north],
        "image": f"sheets/{sheet['id']}.jpg",
        "width": width,
        "height": height,
        "source": sheet["url"],
        "licence": "USGS Historical Topographic Map Collection, public domain",
    }


def detect_sheet(sheet: dict) -> tuple[list[Candidate], list[Candidate], rasterio.Affine, object]:
    src_path = SHEETS_DIR / f"{sheet['id']}.tif"
    found: list[Candidate] = []
    lettering: list[Candidate] = []
    with rasterio.open(src_path) as src:
        for top in range(0, src.height, TILE - OVERLAP):
            for left in range(0, src.width, TILE - OVERLAP):
                window = rasterio.windows.Window(left, top, min(TILE, src.width - left), min(TILE, src.height - top))
                if window.width < 60 or window.height < 60:
                    # A sliver at the sheet edge: covered by the previous tile's overlap.
                    continue
                rgb = src.read(window=window).transpose(1, 2, 0)
                rejected: list[Candidate] = []
                for c in find_candidates(rgb, rejected=rejected):
                    found.append(Candidate(c.row + top, c.col + left, c.ring, c.hollow, c.clear, c.score))
                for c in rejected:
                    lettering.append(Candidate(c.row + top, c.col + left, c.ring, c.hollow, c.clear, c.score))
        return nms(found), nms(lettering), src.transform, src.crs


def nms(cands: list[Candidate], radius: float = 7.0) -> list[Candidate]:
    """Keep the strongest candidate within each small neighbourhood (also removes tile-overlap duplicates)."""
    if not cands:
        return []
    cands = sorted(cands, key=lambda c: c.score, reverse=True)
    pts = np.array([[c.row, c.col] for c in cands], dtype=float)
    tree = KDTree(pts)
    removed = np.zeros(len(cands), dtype=bool)
    keep = []
    for i, c in enumerate(cands):
        if removed[i]:
            continue
        keep.append(c)
        for j in tree.query_radius(pts[i : i + 1], r=radius)[0]:
            removed[j] = True
    return keep


def read_patch_features(src_path, rows, cols) -> np.ndarray:
    feats = []
    with rasterio.open(src_path) as src:
        for r, c in zip(rows, cols):
            window = rasterio.windows.Window(c - 20, r - 20, 41, 41)
            rgb = src.read(window=window, boundless=True, fill_value=255).transpose(1, 2, 0)
            feats.append(patch_features(rgb, 20, 20))
    return np.array(feats)


def random_ink_points(src_path, avoid: np.ndarray, n: int) -> tuple[list[int], list[int]]:
    """Random points on black ink (roads, lettering, borders) away from candidates: classifier negatives."""
    rows, cols = [], []
    tree = KDTree(avoid) if len(avoid) else None
    with rasterio.open(src_path) as src:
        attempts = 0
        while len(rows) < n and attempts < n * 60:
            attempts += 1
            r = random.randint(40, src.height - 41)
            c = random.randint(40, src.width - 41)
            window = rasterio.windows.Window(c - 1, r - 1, 3, 3)
            rgb = src.read(window=window).transpose(1, 2, 0)
            if black_ink(rgb).mean() < 0.5:
                continue
            if tree is not None and tree.query_radius(np.array([[r, c]]), r=9)[0].size:
                continue
            rows.append(r)
            cols.append(c)
    return rows, cols


CACHE_DIR = DATA / "cache"


def sheet_cache(sheet: dict):
    """Per-sheet results, keyed by the detector code and the sheet extent, so a rerun only does new sheets."""
    code = (Path(__file__).parent / "detect.py").read_bytes() + json.dumps(sheet["bbox"]).encode() + b"patch-v1"
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    return CACHE_DIR / f"{sheet['id']}-{hashlib.sha1(code).hexdigest()[:10]}.npz"


def prepare_sheet(sheet: dict) -> str:
    """Overlay image plus detected candidates and training examples for one sheet, saved to the cache."""
    cached = sheet_cache(sheet)
    overlay = cached.with_suffix(".overlay.json")
    if not (overlay.exists() and (OUT / "sheets" / f"{sheet['id']}.jpg").exists()):
        overlay.write_text(json.dumps(make_overlay(sheet)))
    if cached.exists():
        return f"{sheet['id']}: cached"
    cands, lettering, affine, crs = detect_sheet(sheet)
    rows = np.array([c.row for c in cands])
    cols = np.array([c.col for c in cands])
    xs, ys = rasterio.transform.xy(affine, rows, cols)
    lons, lats = transform(crs, "EPSG:4326", list(np.atleast_1d(xs)), list(np.atleast_1d(ys)))
    lons, lats = np.array(lons), np.array(lats)
    w, s, e, n = sheet["bbox"]
    inside = (lons > w) & (lons < e) & (lats > s) & (lats < n)
    cands = [c for c, keep in zip(cands, inside) if keep]
    rows, cols, lons, lats = rows[inside], cols[inside], lons[inside], lats[inside]
    src_path = SHEETS_DIR / f"{sheet['id']}.tif"
    feats = read_patch_features(src_path, rows, cols)
    clean = np.array([c.ring >= 0.6 and c.hollow >= 0.9 and c.clear >= 0.85 for c in cands], dtype=bool)
    # Negatives: squares (buildings) and ring-shaped bits of lettering that the
    # shape checks threw out, hard examples that look like symbols, plus
    # random black ink (roads, borders).
    random.seed(sheet["id"])
    hard = random.sample(lettering, min(len(lettering), 3000))
    neg_rows, neg_cols = random_ink_points(src_path, np.column_stack([rows, cols]), n=min(1500, max(500, int(clean.sum()) // 2)))
    neg_rows += [c.row for c in hard]
    neg_cols += [c.col for c in hard]
    neg_feats = read_patch_features(src_path, neg_rows, neg_cols)
    pos = feats[clean] if len(feats) else np.zeros((0, neg_feats.shape[1] if len(neg_feats) else 1))
    np.savez_compressed(
        cached,
        cands=np.array([[c.row, c.col, c.ring, c.hollow, c.clear, c.score] for c in cands], dtype=float).reshape(-1, 6),
        rows=rows, cols=cols, lons=lons, lats=lats, feats=feats, pos=pos, neg=neg_feats,
    )
    return f"{sheet['id']}: {len(cands)} candidates"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    registry = json.loads(REGISTRY_FILE.read_text())["features"]
    registry = [f for f in registry if f.get("geometry")]
    reg_lon = np.array([f["geometry"]["coordinates"][0] for f in registry])
    reg_lat = np.array([f["geometry"]["coordinates"][1] for f in registry])
    # Great-circle distances, so sheets anywhere in the US are measured correctly.
    reg_tree = BallTree(np.radians(np.column_stack([reg_lat, reg_lon])), metric="haversine")

    sheets_meta, per_sheet = [], {}
    train_x, train_y = [], []
    # Detection is per sheet and CPU-bound: new sheets run in parallel, each saving its own cache.
    todo = [sh for sh in SHEETS if not (sheet_cache(sh).exists() and sheet_cache(sh).with_suffix(".overlay.json").exists() and (OUT / "sheets" / f"{sh['id']}.jpg").exists())]
    if todo:
        from concurrent.futures import ProcessPoolExecutor

        with ProcessPoolExecutor(max_workers=min(6, len(todo))) as pool:
            for done in pool.map(prepare_sheet, todo):
                print(done, flush=True)
    for sheet in SHEETS:
        cached = sheet_cache(sheet)
        meta = json.loads(cached.with_suffix(".overlay.json").read_text())
        sheets_meta.append({**meta, "region": sheet["region"], "name": sheet["name"], "year": sheet["year"]})
        z = np.load(cached)
        cands = [Candidate(int(r[0]), int(r[1]), float(r[2]), float(r[3]), float(r[4]), float(r[5])) for r in z["cands"]]
        train_x += [z["pos"], z["neg"]]
        train_y += [np.ones(len(z["pos"])), np.zeros(len(z["neg"]))]
        per_sheet[sheet["id"]] = {"cands": cands, "rows": z["rows"], "cols": z["cols"], "lons": z["lons"], "lats": z["lats"], "feats": z["feats"]}

    x = np.vstack(train_x)
    y = np.concatenate(train_y)
    clf = HistGradientBoostingClassifier(max_iter=300, learning_rate=0.08, random_state=0)
    cv = cross_val_score(clf, x, y, cv=5, scoring="roc_auc")
    clf.fit(x, y)
    print(f"classifier: {len(y)} examples, 5-fold ROC AUC {cv.mean():.3f}")

    detections, metrics_sheets = [], []
    for sheet in SHEETS:
        d = per_sheet[sheet["id"]]
        conf = clf.predict_proba(d["feats"])[:, 1] if len(d["feats"]) else np.array([])
        ll = np.radians(np.column_stack([d["lats"], d["lons"]])) if len(d["lons"]) else np.zeros((0, 2))
        dist, idx = reg_tree.query(ll, k=1) if len(ll) else (np.zeros((0, 1)), np.zeros((0, 1), int))
        dist = dist * EARTH_M
        kept = 0
        for i, c in enumerate(d["cands"]):
            if conf[i] < 0.5:
                continue
            kept += 1
            reg = registry[int(idx[i][0])]["properties"]
            distance = float(dist[i][0])
            detections.append(
                {
                    "id": f"{sheet['id']}-{c.row}-{c.col}",
                    "sheet": sheet["id"],
                    "lon": round(float(d["lons"][i]), 6),
                    "lat": round(float(d["lats"][i]), 6),
                    "row": int(c.row),
                    "col": int(c.col),
                    "confidence": round(float(conf[i]), 3),
                    "ring": round(c.ring, 3),
                    "nearest_registry": {
                        "api": reg.get("API"),
                        "status": reg.get("WellStatus"),
                        "type": reg.get("WellTypeLabel"),
                        "operator": reg.get("OperatorName"),
                        "field": reg.get("FieldName"),
                        "distance_m": round(distance, 1),
                    },
                    "matched": distance <= sheet.get("match_radius_m", MATCH_RADIUS_M),
                }
            )
        sheet_dets = [t for t in detections if t["sheet"] == sheet["id"]]
        matched = sum(t["matched"] for t in sheet_dets)
        # Chance baseline: how often a random point in the same sheet lands near a registry well.
        w, s, e, n = sheet["bbox"]
        rl = np.random.uniform(w, e, 5000)
        rt = np.random.uniform(s, n, 5000)
        rd, _ = reg_tree.query(np.radians(np.column_stack([rt, rl])), k=1)
        rd = rd * EARTH_M
        baseline = float((rd[:, 0] <= sheet.get("match_radius_m", MATCH_RADIUS_M)).mean())
        metrics_sheets.append(
            {
                "sheet": sheet["id"],
                "name": sheet["name"],
                "year": sheet["year"],
                "candidates": len(d["cands"]),
                "detections": kept,
                "matched_to_registry": matched,
                "match_rate": round(matched / max(kept, 1), 3),
                "random_point_match_rate": round(baseline, 3),
                "match_radius_m": sheet.get("match_radius_m", MATCH_RADIUS_M),
                "unmatched": kept - matched,
            }
        )
        print(metrics_sheets[-1])

    # Registry wells inside the sheets, slimmed for the app.
    slim = []
    for f, lon, lat in zip(registry, reg_lon, reg_lat):
        home = next((sh for sh in SHEETS if sh["bbox"][0] < lon < sh["bbox"][2] and sh["bbox"][1] < lat < sh["bbox"][3]), None)
        if home is None:
            continue
        p = f["properties"]
        slim.append({"api": p.get("API"), "region": home["region"], "lon": round(float(lon), 6), "lat": round(float(lat), 6), "status": p.get("WellStatus"), "type": p.get("WellTypeLabel"), "operator": p.get("OperatorName"), "field": p.get("FieldName"), "lease": (p.get("LeaseName") or "").strip() or None, "well_number": str(p.get("WellNumber") or "").strip() or None})

    (OUT / "sheets.json").write_text(json.dumps(sheets_meta, indent=1))
    (OUT / "detections.json").write_text(json.dumps(detections))
    (OUT / "registry.json").write_text(json.dumps(slim))
    (OUT / "metrics.json").write_text(
        json.dumps(
            {
                "match_radius_m": MATCH_RADIUS_M,
                "classifier": {"examples": int(len(y)), "positives": int(y.sum()), "roc_auc_cv5": round(float(cv.mean()), 3)},
                "sheets": metrics_sheets,
                "notes": [
                    "Match rate is the share of detections within the match radius of a CalGEM registry well.",
                    "The random-point rate is the same measure for random points, so the gap between them shows real signal.",
                    "Unmatched detections are the candidates worth a human check: possibly undocumented wells, possibly detector errors.",
                ],
            },
            indent=1,
        )
    )
    import joblib

    joblib.dump(clf, OUT / "classifier.joblib")
    print("done")


if __name__ == "__main__":
    main()
