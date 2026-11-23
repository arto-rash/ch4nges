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


def ogim_registry(sheets: list[dict]) -> list[dict]:
    """Registry wells for sheets outside California, from EDF's OGIM database.

    OGIM gathers the state registries (Oklahoma, Texas, Kansas, Pennsylvania...).
    Features come back shaped like CalGEM's, so the rest of the pipeline is the
    same; the field name comes from OGIM's oil-field outlines."""
    import sqlite3

    from shapely import wkb
    from shapely.geometry import Point
    from shapely.strtree import STRtree

    from pipeline.config import OGIM_FILE

    db = sqlite3.connect(f"file:{OGIM_FILE}?mode=ro", uri=True)
    boxes = [(s["bbox"][0] - 0.005, s["bbox"][1] - 0.005, s["bbox"][2] + 0.005, s["bbox"][3] + 0.005) for s in sheets]
    w, so, e, n = min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)
    rows = db.execute(
        "SELECT OGIM_ID, FAC_ID, FAC_NAME, FAC_STATUS, FAC_TYPE, OPERATOR, SPUD_DATE, LATITUDE, LONGITUDE FROM Oil_and_Natural_Gas_Wells "
        "WHERE COUNTRY = 'UNITED STATES OF AMERICA' AND LONGITUDE BETWEEN ? AND ? AND LATITUDE BETWEEN ? AND ?",
        (w, e, so, n),
    ).fetchall()
    rows = [r for r in rows if any(b[0] <= r[8] <= b[2] and b[1] <= r[7] <= b[3] for b in boxes)]
    fields, names = [], []
    for blob, name in db.execute("SELECT geom, NAME FROM Oil_and_Natural_Gas_Fields WHERE COUNTRY LIKE '%UNITED STATES%'"):
        if blob and blob[:2] == b"GP":
            env = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}.get((blob[3] >> 1) & 0b111, 0)
            g = wkb.loads(blob[8 + env :])
            if g.bounds[2] >= w and g.bounds[0] <= e and g.bounds[3] >= so and g.bounds[1] <= n:
                fields.append(g)
                names.append(name)
    tree = STRtree(fields) if fields else None
    seen: set[str] = set()
    out = []
    for oid, fac_id, name, status, ftype, operator, spud, lat, lon in rows:
        api = str(fac_id).strip() if fac_id and str(fac_id).strip() not in {"", "N/A"} else f"OGIM-{oid}"
        if api in seen:
            api = f"{api}-{oid}"
        seen.add(api)
        field = None
        if tree is not None:
            pt = Point(lon, lat)
            for j in tree.query(pt):
                if fields[j].contains(pt) and names[j] and names[j] != "N/A":
                    field = names[j].title()
                    break
        out.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [lon, lat]},
                "properties": {
                    "API": api, "WellStatus": status if status != "N/A" else None, "WellTypeLabel": ftype if ftype != "N/A" else None,
                    "OperatorName": operator if operator != "N/A" else None, "FieldName": field, "SpudDate": spud,
                    "LeaseName": name if name and name != "N/A" else None, "WellNumber": None, "Source": "OGIM v3.0",
                },
            }
        )
    return out


def fetch_registry() -> None:
    """CalGEM for Californian sheets, sheet by sheet; OGIM for the other states."""
    by_api: dict[str, dict] = {}
    others = [s for s in SHEETS if s.get("registry") == "ogim"]
    if others:
        for f in ogim_registry(others):
            by_api[str(f["properties"]["API"])] = f
        print(f"registry: OGIM, {len(by_api)} wells for {len(others)} sheets outside California")
    for sheet in [s for s in SHEETS if s.get("registry", "calgem") == "calgem"]:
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
