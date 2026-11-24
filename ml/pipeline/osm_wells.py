"""Oil and gas wells mapped in OpenStreetMap (man_made=petroleum_well), for the
countries EDF's OGIM has no registry for. One small Overpass query per country,
politely paced, saved to data/osm_wells/<ISO>.json so a failed run resumes.

    python -m pipeline.osm_wells
"""

from __future__ import annotations

import json
import time

import requests

from pipeline.config import DATA

OUT = DATA / "osm_wells"
ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]
# ISO 3166-1 codes of oil and gas countries with no well registry in OGIM v3.0
COUNTRIES = [
    # Caspian, Middle East and the big gaps first
    "AZ", "KZ", "TM", "UZ", "GE", "IR", "IQ", "BH", "KW", "OM", "QA", "SY", "TR",
    "CN", "ID", "MM", "MY", "BN", "IN", "PK", "JP", "TH", "VN", "PH", "TW", "BD", "KR",
    "RO", "UA", "PL", "HU", "AL", "CZ", "AT", "SK", "HR", "RS", "BG", "FR", "ES", "PT",
    "EG", "DZ", "TN", "MA", "NG", "GA", "AO", "CM", "CG", "TD",
    "EC", "TT", "CL", "CU", "GT", "BZ",
    "RU",  # largest, last
]


def fetch(iso: str) -> list[dict]:
    query = f'[out:json][timeout:170];area["ISO3166-1"="{iso}"][admin_level=2]->.a;node["man_made"="petroleum_well"](area.a);out;'
    last = None
    for attempt in range(4):
        url = ENDPOINTS[attempt % len(ENDPOINTS)]
        try:
            r = requests.post(url, data={"data": query}, timeout=(20, 200), headers={"User-Agent": "ch4nges-prototype/0.1 (student project)"})
            if r.status_code == 200:
                return r.json().get("elements", [])
            last = f"HTTP {r.status_code}"
        except Exception as exc:  # busy public servers: wait and try the next one
            last = str(exc)[:80]
        time.sleep(15 * (attempt + 1))
    raise RuntimeError(last)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for iso in COUNTRIES:
        target = OUT / f"{iso}.json"
        if target.exists():
            continue
        try:
            els = fetch(iso)
        except RuntimeError as exc:
            print(f"{iso}: failed ({exc})", flush=True)
            continue
        target.write_text(json.dumps([{"id": e["id"], "lat": e["lat"], "lon": e["lon"], "tags": e.get("tags", {})} for e in els]))
        print(f"{iso}: {len(els)} wells", flush=True)
        time.sleep(5)


if __name__ == "__main__":
    main()
