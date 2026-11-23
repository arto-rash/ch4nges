"""Shared settings for the CH4NGES map pipeline.

The three sheets are USGS 1:24,000 quadrangles printed in 1954 that cover the
Kern River and Oildale oil fields in Kern County, California. Berkeley Lab
validated its own lost-well detector in this county, so results can be
compared with published work. The bounding boxes are the quadrangle
neatlines as published by The National Map.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SHEETS_DIR = DATA / "sheets"
OUT = ROOT / "out"
REGISTRY_FILE = DATA / "registry.geojson"

SHEETS = [
    {
        "id": "oildale-1954",
        "name": "Oildale",
        "year": 1954,
        "scale": 24000,
        "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/CA/CA_Oildale_293664_1954_24000_geo.tif",
        "bbox": (-119.125, 35.375, -119.0, 35.5),
    },
    {
        "id": "oil-center-1954",
        "name": "Oil Center",
        "year": 1954,
        "scale": 24000,
        "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/CA/CA_Oil%20Center_293660_1954_24000_geo.tif",
        "bbox": (-119.0, 35.375, -118.875, 35.5),
    },
    {
        "id": "north-of-oildale-1954",
        "name": "North of Oildale",
        "year": 1954,
        "scale": 24000,
        "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/CA/CA_North%20of%20Oildale_293588_1954_24000_geo.tif",
        "bbox": (-119.125, 35.5, -119.0, 35.625),
    },
]

# California Geologic Energy Management Division (CalGEM) public well registry.
REGISTRY_URL = "https://gis.conservation.ca.gov/server/rest/services/WellSTAR/Wells/MapServer/0/query"

# A detection counts as a registry match when it lies within this distance of
# a registry well. 40 m covers symbol placement error at 1:24,000 (about 1.7 mm
# on paper) plus registry coordinate error.
MATCH_RADIUS_M = 40.0
