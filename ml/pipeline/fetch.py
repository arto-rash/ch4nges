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
    """Page through the CalGEM ArcGIS layer sheet by sheet (the regions are far apart)."""
    by_api: dict[str, dict] = {}
    for sheet in SHEETS:
        min_x, min_y, max_x, max_y = sheet["bbox"]
        offset, page = 0, 2000
        while True:
            params = {
                "where": "1=1",
                "geometry": f"{min_x - 0.005},{min_y - 0.005},{max_x + 0.005},{max_y + 0.005}",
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
            for f in batch:
                by_api[str(f["properties"].get("API"))] = f
            if len(batch) < page:
                break
            offset += page
        print(f"registry: {sheet['id']}, {len(by_api)} wells so far")
    REGISTRY_FILE.write_text(json.dumps({"type": "FeatureCollection", "features": list(by_api.values())}))


if __name__ == "__main__":
    fetch_sheets()
    fetch_registry()
