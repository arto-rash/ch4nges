"""Worldwide oil and gas context from OGIM: field outlines, offshore platforms
and gas flares, as GeoJSON lines for tippecanoe (one layer each).

These cover places with no open well registry (Azerbaijan's Absheron and
Caspian fields among them), so the map is never empty where oil was produced.

    python -m pipeline.world_infra data/ogim/OGIM_v3.0.gpkg out/tiles \
        | tippecanoe ... -o out/tiles/infra.pmtiles
"""

from __future__ import annotations

import json
import sqlite3
import sys

from shapely import wkb
from shapely.geometry import mapping

NA = {"", "N/A", "NA", "NONE", "NULL", "UNKNOWN", "-"}


def clean(value) -> str | None:
    if value is None:
        return None
    v = str(value).strip()
    return None if v.upper() in NA else v


def gpkg_geometry(blob: bytes):
    """GeoPackage binary: 'GP', version, flags, srs id, optional envelope, then WKB."""
    if not blob or blob[:2] != b"GP":
        return None
    flags = blob[3]
    envelope = (flags >> 1) & 0b111
    size = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}.get(envelope, 0)
    return wkb.loads(blob[8 + size :])


STATS: dict = {"countries": {}, "azerbaijan": {}}


def emit(layer: str, geom, props: dict) -> None:
    for c in (props.get("c") or "").split(","):
        if c.strip():
            STATS["countries"].setdefault(layer, set()).add(c.strip())
            if c.strip() == "AZERBAIJAN":
                STATS["azerbaijan"][layer] = STATS["azerbaijan"].get(layer, 0) + 1
    feature = {"type": "Feature", "tippecanoe": {"layer": layer}, "geometry": mapping(geom), "properties": {k: v for k, v in props.items() if v is not None}}
    sys.stdout.write(json.dumps(feature, separators=(",", ":")))
    sys.stdout.write("\n")


def main(gpkg: str, out_dir: str) -> None:
    db = sqlite3.connect(f"file:{gpkg}?mode=ro", uri=True)
    counts = {}

    n = 0
    for blob, name, country, off, area in db.execute("SELECT geom, NAME, COUNTRY, ON_OFFSHORE, AREA_KM2 FROM Oil_and_Natural_Gas_Fields"):
        g = gpkg_geometry(blob)
        if g is None or g.is_empty:
            continue
        g = g.simplify(0.001, preserve_topology=True)
        emit("fields", g, {"n": clean(name), "c": clean(country), "off": 1 if "OFFSHORE" in (off or "") else None, "a": round(area, 1) if area else None})
        n += 1
    counts["fields"] = n

    n = 0
    for lat, lng, name, operator, country, status, year in db.execute(
        "SELECT LATITUDE, LONGITUDE, FAC_NAME, OPERATOR, COUNTRY, OGIM_STATUS, INSTALL_DATE FROM Offshore_Platforms"
    ):
        if lat is None or lng is None:
            continue
        y = int(year[:4]) if year and str(year)[:4].isdigit() else None
        emit("platforms", _pt(lng, lat), {"n": clean(name), "op": clean(operator), "c": clean(country), "s": clean(status), "y": y})
        n += 1
    counts["platforms"] = n

    n = 0
    cols = [r[1] for r in db.execute("PRAGMA table_info(Natural_Gas_Flaring_Detections)")]
    years = sorted(c for c in cols if c.startswith("MMCF_"))
    latest = years[-2] if len(years) > 1 else years[-1]  # the newest year is often partial
    for row in db.execute(f"SELECT LATITUDE, LONGITUDE, COUNTRY, {latest}, {', '.join(years)} FROM Natural_Gas_Flaring_Detections"):
        lat, lng, country, recent, *series = row
        if lat is None or lng is None:
            continue
        volume = recent if recent is not None else next((v for v in reversed(series) if v), None)
        emit("flares", _pt(lng, lat), {"c": clean(country), "v": round(float(volume), 2) if volume else None})
        n += 1
    counts["flares"] = n
    counts["flare_year"] = int(latest.split("_")[1])
    stats = {"source": "OGIM v3.0, Environmental Defense Fund, CC BY 4.0", **counts, "countries": {k: len(v) for k, v in STATS["countries"].items()}, "azerbaijan": STATS["azerbaijan"]}
    Path(out_dir).mkdir(parents=True, exist_ok=True)
    (Path(out_dir) / "infra-stats.json").write_text(json.dumps(stats, indent=1))
    print(json.dumps(counts), file=sys.stderr)


def _pt(lng: float, lat: float):
    from shapely.geometry import Point

    return Point(round(lng, 6), round(lat, 6))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
