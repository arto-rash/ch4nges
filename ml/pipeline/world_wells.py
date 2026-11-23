"""Worldwide registered wells from EDF's OGIM database, as vector tiles.

OGIM (Oil and Gas Infrastructure Mapping, Environmental Defense Fund, CC BY 4.0)
gathers national and state well registries into one GeoPackage. This script
streams its wells layer as GeoJSON lines, with short property names to keep
the tiles small, and writes totals for the map legend.

    python -m pipeline.world_wells data/ogim/OGIM_v3.0.gpkg out/tiles \
        | tippecanoe ... -o out/tiles/wells.pmtiles
"""

from __future__ import annotations

import json
import sqlite3
import sys
from collections import Counter
from pathlib import Path

# OGIM_STATUS binned into what matters for leaks: wells nobody runs any more
# (abandoned), wells that are idle (inactive), wells in use, and the rest.
STATUS = {
    "ABANDONED": "abandoned",
    "INACTIVE": "inactive",
    "PRODUCING": "active",
    "INJECTING": "active",
    "OPERATIONAL": "active",
    "COMPLETED": "active",
}


def wells_table(db: sqlite3.Connection) -> str:
    rows = db.execute("SELECT table_name FROM gpkg_contents WHERE data_type = 'features'").fetchall()
    names = [r[0] for r in rows]
    for n in names:
        if "well" in n.lower() and "inject" not in n.lower():
            return n
    raise SystemExit(f"no wells layer among {names}")


def year(value: str | None) -> int | None:
    if not value or len(value) < 4 or not value[:4].isdigit():
        return None
    y = int(value[:4])
    return y if 1800 <= y <= 2030 else None


def clean(value: str | None) -> str | None:
    if value is None:
        return None
    v = str(value).strip()
    return None if v.upper() in {"", "N/A", "NA", "NONE", "NULL", "UNKNOWN", "-"} else v


def main(gpkg: str, out_dir: str) -> None:
    db = sqlite3.connect(f"file:{gpkg}?mode=ro", uri=True)
    table = wells_table(db)
    cols = {r[1].upper(): r[1] for r in db.execute(f'PRAGMA table_info("{table}")')}

    def col(name: str) -> str:
        return f'"{cols[name]}"' if name in cols else "NULL"

    query = (
        f"SELECT {col('OGIM_ID')}, {col('LATITUDE')}, {col('LONGITUDE')}, {col('OGIM_STATUS')}, {col('FAC_STATUS')}, "
        f"{col('FAC_NAME')}, {col('OPERATOR')}, {col('COUNTRY')}, {col('STATE_PROV')}, {col('SPUD_DATE')}, "
        f"{col('COMP_DATE')}, {col('ON_OFFSHORE')} FROM \"{table}\""
    )
    status_count: Counter[str] = Counter()
    countries: Counter[str] = Counter()
    orphan_total = 0
    out = sys.stdout
    for oid, lat, lng, ogim_status, fac_status, name, operator, country, state, spud, comp, off in db.execute(query):
        if lat is None or lng is None or not (-90 <= lat <= 90 and -180 <= lng <= 180) or (lat == 0 and lng == 0):
            continue
        s = STATUS.get((ogim_status or "").upper(), "other")
        orphan = "ORPHAN" in (fac_status or "").upper()
        if orphan:
            orphan_total += 1
            if s == "other":
                s = "abandoned"
        props: dict[str, object] = {"id": oid, "s": s}
        if orphan:
            props["o"] = 1
        if v := clean(name):
            props["n"] = v[:60]
        if v := clean(operator):
            props["op"] = v[:60]
        if v := clean(country):
            props["c"] = v
        if v := clean(state):
            props["st"] = v
        if y := year(spud) or year(comp):
            props["y"] = y
        if (off or "").upper() == "OFFSHORE":
            props["off"] = 1
        status_count[s] += 1
        countries[clean(country) or "?"] += 1
        out.write(json.dumps({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(lng, 6), round(lat, 6)]}, "properties": props}, separators=(",", ":")))
        out.write("\n")

    Path(out_dir).mkdir(parents=True, exist_ok=True)
    stats = {
        "source": "OGIM v3.0, Environmental Defense Fund, CC BY 4.0",
        "total": sum(status_count.values()),
        "orphan": orphan_total,
        "countries": len([c for c in countries if c != "?"]),
        "status": dict(status_count),
        "by_country": dict(countries.most_common()),
    }
    (Path(out_dir) / "wells-stats.json").write_text(json.dumps(stats, indent=1))
    print(f"{stats['total']:,} wells, {stats['countries']} countries, {orphan_total:,} orphan", file=sys.stderr)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
