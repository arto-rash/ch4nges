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
    from pipeline.config import DATA as _DATA

    replaced = {"COLOMBIA"} if (_DATA / "extra" / "co_anh.json").exists() else set()
    for oid, lat, lng, ogim_status, fac_status, name, operator, country, state, spud, comp, off in db.execute(query):
        if country in replaced:
            continue
        if lat is None or lng is None or not (-90 <= lat <= 90 and -180 <= lng <= 180) or (lat == 0 and lng == 0):
            continue
        s = STATUS.get((ogim_status or "").upper(), "other")
        orphan = "ORPHAN" in (fac_status or "").upper()
        if orphan:
            orphan_total += 1
            if s == "other":
                s = "abandoned"
        props: dict[str, object] = {"id": oid, "s": s, "src": "ogim"}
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

    # Other open sources, for countries OGIM has no registry for.
    extra_count: Counter[str] = Counter()
    for f in extra_features():
        p = f["properties"]
        status_count[p["s"]] += 1
        countries[p.get("c") or "?"] += 1
        extra_count[p["src"]] += 1
        if p.get("o"):
            orphan_total += 1
        out.write(json.dumps(f, separators=(",", ":")))
        out.write("\n")

    Path(out_dir).mkdir(parents=True, exist_ok=True)
    stats = {
        "source": "OGIM v3.0 (EDF, CC BY 4.0); OpenStreetMap (ODbL); Petroleum Agency SA; MITECO Spain (CC BY 4.0); DGEG Portugal; ANH Colombia",
        "extra_sources": dict(extra_count),
        "total": sum(status_count.values()),
        "orphan": orphan_total,
        "countries": len([c for c in countries if c != "?"]),
        "status": dict(status_count),
        "by_country": dict(countries.most_common()),
    }
    (Path(out_dir) / "wells-stats.json").write_text(json.dumps(stats, indent=1))
    print(f"{stats['total']:,} wells, {stats['countries']} countries, {orphan_total:,} orphan", file=sys.stderr)


OSM_COUNTRY = {
    "AZ": "AZERBAIJAN", "RU": "RUSSIA", "TR": "TURKEY", "HU": "HUNGARY", "BH": "BAHRAIN", "UA": "UKRAINE", "KZ": "KAZAKHSTAN",
    "RO": "ROMANIA", "TM": "TURKMENISTAN", "UZ": "UZBEKISTAN", "PL": "POLAND", "AL": "ALBANIA", "CZ": "CZECHIA", "GE": "GEORGIA",
    "AT": "AUSTRIA", "SK": "SLOVAKIA", "HR": "CROATIA", "RS": "SERBIA", "BG": "BULGARIA", "FR": "FRANCE", "ES": "SPAIN",
    "PT": "PORTUGAL", "IR": "IRAN", "IQ": "IRAQ", "KW": "KUWAIT", "OM": "OMAN", "QA": "QATAR", "SY": "SYRIA", "EG": "EGYPT",
    "DZ": "ALGERIA", "TN": "TUNISIA", "MA": "MOROCCO", "NG": "NIGERIA", "GA": "GABON", "AO": "ANGOLA", "CM": "CAMEROON",
    "CG": "CONGO", "TD": "CHAD", "ID": "INDONESIA", "MY": "MALAYSIA", "BN": "BRUNEI", "MM": "MYANMAR", "CN": "CHINA",
    "IN": "INDIA", "JP": "JAPAN", "TH": "THAILAND", "VN": "VIET NAM", "PH": "PHILIPPINES", "TW": "TAIWAN", "PK": "PAKISTAN",
    "BD": "BANGLADESH", "KR": "KOREA", "EC": "ECUADOR", "TT": "TRINIDAD AND TOBAGO", "CL": "CHILE", "CU": "CUBA",
    "GT": "GUATEMALA", "BZ": "BELIZE",
}


def osm_status(tags: dict) -> str:
    keys = " ".join(tags).lower() + " " + " ".join(str(v) for v in tags.values()).lower()
    if "abandon" in keys or "disused" in keys or "ruins" in keys or "historic" in tags:
        return "abandoned"
    if "construction" in keys or "proposed" in keys:
        return "other"
    return "other"


def read_dbf(path: Path) -> list[dict]:
    """A dBase table, read directly (the point shapefile carries its coordinates as fields)."""
    import struct

    rows = []
    with open(path, "rb") as f:
        hdr = f.read(32)
        n, hl, rl = struct.unpack("<I", hdr[4:8])[0], struct.unpack("<H", hdr[8:10])[0], struct.unpack("<H", hdr[10:12])[0]
        fields = []
        while True:
            d = f.read(32)
            if d[0] == 0x0D:
                break
            fields.append((d[:11].split(b"\0")[0].decode(), d[16]))
        f.seek(hl)
        for _ in range(n):
            rec, pos, row = f.read(rl), 1, {}
            for name, size in fields:
                row[name] = rec[pos : pos + size].decode("latin1").strip()
                pos += size
            rows.append(row)
    return rows


def extra_features():
    from pipeline.config import DATA

    # OpenStreetMap wells, one file per country (pipeline.osm_wells)
    for path in sorted((DATA / "osm_wells").glob("*.json")):
        country = OSM_COUNTRY.get(path.stem, path.stem)
        for e in json.loads(path.read_text()):
            t = e.get("tags", {})
            props = {"id": int(e["id"]), "s": osm_status(t), "src": "osm", "c": country}
            if v := clean(t.get("name") or t.get("ref")):
                props["n"] = v[:60]
            if v := clean(t.get("operator")):
                props["op"] = v[:60]
            if y := year(t.get("start_date")):
                props["y"] = y
            yield {"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(e["lon"], 6), round(e["lat"], 6)]}, "properties": props}
    # National registries fetched by pipeline.extra_registries (Spain, Portugal, Colombia)
    for i, path in enumerate(sorted((DATA / "extra").glob("*.json"))):
        for j, w in enumerate(json.loads(path.read_text())):
            props = {"id": 800_000_000 + i * 1_000_000 + j, "s": w.get("status") or "other", "src": w["src"], "c": w["country"]}
            if v := clean(w.get("name")):
                props["n"] = str(v)[:60]
            if v := clean(w.get("operator")):
                props["op"] = str(v)[:60]
            if w.get("year"):
                props["y"] = int(w["year"])
            yield {"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(w["lon"], 6), round(w["lat"], 6)]}, "properties": props}
    # Petroleum Agency SA: onshore wells of South Africa
    za = DATA / "extra" / "za_pasa_onshore_wells.dbf"
    if za.exists():
        for i, r in enumerate(read_dbf(za)):
            try:
                lon, lat = float(r["POINT_X"]), float(r["POINT_Y"])
            except ValueError:
                continue
            hc = (r.get("HC_status") or "") + " " + (r.get("crstatus") or "")
            props = {"id": 900_000_000 + i, "s": "abandoned" if any(k in hc.lower() for k in ("dry", "abandon", "plugged")) else "other", "src": "pasa", "c": "SOUTH AFRICA"}
            if v := clean(r.get("Well_name") or r.get("uwi")):
                props["n"] = v[:60]
            if v := clean(r.get("Operator")):
                props["op"] = v[:60]
            if y := year("-".join(reversed((r.get("Spud_date") or "").split("/")))):
                props["y"] = y
            yield {"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(lon, 6), round(lat, 6)]}, "properties": props}


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
