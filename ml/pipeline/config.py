"""Shared settings for the CH4NGES map pipeline.

Nine USGS 1:24,000 quadrangles printed 1950 to 1954 over the Kern River,
Kern Front, Midway-Sunset and Elk Hills oil fields in Kern County,
California. Berkeley Lab validated its own lost-well detector in this
county, so results can be compared with published work. The bounding boxes are the quadrangle
neatlines as published by The National Map.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SHEETS_DIR = DATA / "sheets"
OUT = ROOT / "out"
REGISTRY_FILE = DATA / "registry.geojson"

BASE = "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/CA/"
SHEETS = [
    {"id": "oildale-1954", "name": "Oildale", "year": 1954, "scale": 24000, "url": BASE + "CA_Oildale_293664_1954_24000_geo.tif", "bbox": (-119.125, 35.375, -119.0, 35.5)},
    {"id": "oil-center-1954", "name": "Oil Center", "year": 1954, "scale": 24000, "url": BASE + "CA_Oil%20Center_293660_1954_24000_geo.tif", "bbox": (-119.0, 35.375, -118.875, 35.5)},
    {"id": "north-of-oildale-1954", "name": "North of Oildale", "year": 1954, "scale": 24000, "url": BASE + "CA_North%20of%20Oildale_293588_1954_24000_geo.tif", "bbox": (-119.125, 35.5, -119.0, 35.625)},
    {"id": "fellows-1950", "name": "Fellows", "year": 1950, "scale": 24000, "url": BASE + "CA_Fellows_290493_1950_24000_geo.tif", "bbox": (-119.625, 35.125, -119.5, 35.25)},
    {"id": "taft-1950", "name": "Taft", "year": 1950, "scale": 24000, "url": BASE + "CA_Taft_300777_1950_24000_geo.tif", "bbox": (-119.5, 35.125, -119.375, 35.25)},
    {"id": "maricopa-1950", "name": "Maricopa", "year": 1950, "scale": 24000, "url": BASE + "CA_Maricopa_101020_1950_24000_geo.tif", "bbox": (-119.5, 35.0, -119.375, 35.125)},
    {"id": "reward-1950", "name": "Reward", "year": 1950, "scale": 24000, "url": BASE + "CA_Reward_294641_1950_24000_geo.tif", "bbox": (-119.75, 35.25, -119.625, 35.375)},
    {"id": "west-elk-hills-1950", "name": "West Elk Hills", "year": 1950, "scale": 24000, "url": BASE + "CA_West%20Elk%20Hills_301277_1950_24000_geo.tif", "bbox": (-119.625, 35.25, -119.5, 35.375)},
    {"id": "east-elk-hills-1954", "name": "East Elk Hills", "year": 1954, "scale": 24000, "url": BASE + "CA_East%20Elk%20Hills_290153_1954_24000_geo.tif", "bbox": (-119.5, 35.25, -119.375, 35.375)},
]

# California Geologic Energy Management Division (CalGEM) public well registry.
REGISTRY_URL = "https://gis.conservation.ca.gov/server/rest/services/WellSTAR/Wells/MapServer/0/query"

# A detection counts as a registry match when it lies within this distance of
# a registry well. 40 m covers symbol placement error at 1:24,000 (about 1.7 mm
# on paper) plus registry coordinate error.
MATCH_RADIUS_M = 40.0
