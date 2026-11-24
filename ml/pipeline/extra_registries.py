"""National well registries that OGIM lacks or has in an older version.

- Spain: hydrocarbon wells (sondeos), Ministry for the Ecological Transition (MITECO), WFS, CC BY 4.0
- Portugal: petroleum exploration wells, Directorate-General for Energy and Geology (DGEG), ArcGIS REST
- Colombia: wells (Pozos), National Hydrocarbons Agency (ANH) Geovisor, ArcGIS REST, updated 2026;
  replaces OGIM's Colombian wells in the world layer

Each is saved to data/extra/<code>.json as a plain list of wells:
{lon, lat, name, operator, year, status, country, src}.

    python -m pipeline.extra_registries
"""

from __future__ import annotations

import json
import re
import time
import xml.etree.ElementTree as ET

import requests

from pipeline.config import DATA

OUT = DATA / "extra"
UA = {"User-Agent": "ch4nges-prototype/0.1 (student project)"}


def spain() -> list[dict]:
    url = "https://geoportal.minetur.gob.es/cgi-bin/mapservath?SERVICE=WFS&VERSION=1.1.0&REQUEST=GetFeature&TYPENAME=sondeos"
    root = ET.fromstring(requests.get(url, headers=UA, timeout=180).content)
    wells = []
    for m in root.iter():
        if not m.tag.endswith("featureMember"):
            continue
        f = list(m)[0]
        v = {c.tag.split("}")[1]: (c.text or "").strip() for c in f}
        try:
            lon, lat = float(v["x"]), float(v["y"])
        except (KeyError, ValueError):
            continue
        active = v.get("activo") == "1"
        wells.append({"lon": lon, "lat": lat, "name": f"Sondeo {v.get('identificador', '')}".strip(), "operator": None, "year": None,
                      "status": "other" if active else "abandoned", "country": "SPAIN", "src": "miteco"})
    return wells


def portugal() -> list[dict]:
    url = "https://servergeo.dgeg.gov.pt/arcgis/rest/services/Visualizadores/PPEP/MapServer/6/query"
    d = requests.get(url, params={"where": "1=1", "outFields": "*", "outSR": 4326, "f": "geojson"}, headers=UA, timeout=180).json()
    wells = []
    for f in d.get("features", []):
        if not f.get("geometry"):
            continue
        p = f["properties"]
        lon, lat = f["geometry"]["coordinates"][:2]
        year = p.get("ano")
        wells.append({"lon": lon, "lat": lat, "name": p.get("nome"), "operator": p.get("operador"),
                      "year": int(year) if str(year or "").isdigit() else None, "status": "other", "country": "PORTUGAL", "src": "dgeg"})
    return wells


def colombia() -> list[dict]:
    url = "https://geovisor.anh.gov.co/server/rest/services/GEOVISOR_v32/ANH_InsGDB/MapServer/1/query"
    wells, offset, page = [], 0, 2000
    while True:
        params = {"where": "1=1", "outFields": "UWI,WELL_NAME,WELL_LONGI,WELL_LATIT", "outSR": 4326, "f": "geojson",
                  "resultOffset": offset, "resultRecordCount": page, "orderByFields": "OBJECTID"}
        for attempt in range(4):
            try:
                d = requests.get(url, params=params, headers=UA, timeout=180).json()
                break
            except Exception:
                time.sleep(10 * (attempt + 1))
        else:
            raise RuntimeError("ANH Geovisor unreachable")
        feats = d.get("features", [])
        for f in feats:
            if not f.get("geometry"):
                continue
            p = f["properties"]
            lon, lat = f["geometry"]["coordinates"][:2]
            wells.append({"lon": lon, "lat": lat, "name": p.get("WELL_NAME"), "operator": None, "year": None,
                          "status": "other", "country": "COLOMBIA", "src": "anh", "uwi": p.get("UWI")})
        print(f"  colombia: {len(wells):,}", flush=True)
        if len(feats) < page:
            break
        offset += page
        time.sleep(1)
    return wells


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for code, fn in (("es_miteco", spain), ("pt_dgeg", portugal), ("co_anh", colombia)):
        target = OUT / f"{code}.json"
        if target.exists():
            print(f"{code}: cached")
            continue
        wells = [w for w in fn() if -180 <= w["lon"] <= 180 and -90 <= w["lat"] <= 90 and not (w["lon"] == 0 and w["lat"] == 0)]
        target.write_text(json.dumps(wells))
        print(f"{code}: {len(wells):,} wells")


if __name__ == "__main__":
    main()
