"""Download the historical map sheets and the matching registry wells.

Run: python -m pipeline.fetch
Files already on disk are not downloaded again.
"""

import json

import requests

from pipeline.config import REGISTRY_FILE, REGISTRY_URL, SHEETS, SHEETS_DIR


def fetch_sheets() -> None:
    SHEETS_DIR.mkdir(parents=True, exist_ok=True)
    for sheet in SHEETS:
        target = SHEETS_DIR / f"{sheet['id']}.tif"
        if target.exists() and target.stat().st_size > 1_000_000:
            print(f"sheet {sheet['id']}: already downloaded")
            continue
        print(f"sheet {sheet['id']}: downloading")
        with requests.get(sheet["url"], stream=True, timeout=120) as response:
            response.raise_for_status()
            with open(target, "wb") as handle:
                for chunk in response.iter_content(chunk_size=1 << 20):
                    handle.write(chunk)


def fetch_registry() -> None:
    """Page through the CalGEM ArcGIS layer for the union of the sheet extents."""
    min_x = min(s["bbox"][0] for s in SHEETS)
    min_y = min(s["bbox"][1] for s in SHEETS)
    max_x = max(s["bbox"][2] for s in SHEETS)
    max_y = max(s["bbox"][3] for s in SHEETS)
    features: list[dict] = []
    offset = 0
    page = 2000
    while True:
        params = {
            "where": "1=1",
            "geometry": f"{min_x},{min_y},{max_x},{max_y}",
            "geometryType": "esriGeometryEnvelope",
            "inSR": "4326",
            "spatialRel": "esriSpatialRelIntersects",
            "outFields": "API,WellStatus,WellTypeLabel,OperatorName,FieldName,SpudDate,LeaseName,WellNumber",
            "returnGeometry": "true",
            "outSR": "4326",
            "resultOffset": offset,
            "resultRecordCount": page,
            "orderByFields": "OBJECTID",
            "f": "geojson",
        }
        response = requests.get(REGISTRY_URL, params=params, timeout=120)
        response.raise_for_status()
        batch = response.json().get("features", [])
        features.extend(batch)
        print(f"registry: {len(features)} wells")
        if len(batch) < page:
            break
        offset += page
    REGISTRY_FILE.write_text(json.dumps({"type": "FeatureCollection", "features": features}))


if __name__ == "__main__":
    fetch_sheets()
    fetch_registry()
