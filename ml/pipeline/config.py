"""Shared settings for the CH4NGES map pipeline.

USGS 1:24,000 quadrangles printed 1949 to 1954 over two Californian oil
regions, both covered by the CalGEM well registry:

- Kern County: the Kern River, Kern Front, Midway-Sunset and Elk Hills
  fields. Berkeley Lab validated its own lost-well detector here, so results
  can be compared with published work.
- Los Angeles Basin: Long Beach, Signal Hill, Wilmington, Torrance,
  Inglewood, Beverly Hills, Salt Lake, Los Angeles City, Whittier, Brea-Olinda,
  Huntington Beach and Seal Beach, where old wells sit among homes.

The bounding boxes are the quadrangle extents published by The National Map.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SHEETS_DIR = DATA / "sheets"
OUT = ROOT / "out"
REGISTRY_FILE = DATA / "registry.geojson"

BASE = "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/CA/"
# West Elk Hills (1950) was tried and left out: it covers Naval Petroleum
# Reserve No. 1, and the sheet does not draw the reserve's wells.
SHEETS = [
    {"id": "oildale-1954", "region": "kern-county", "name": "Oildale", "year": 1954, "scale": 24000, "url": BASE + "CA_Oildale_293664_1954_24000_geo.tif", "bbox": (-119.125, 35.375, -119.0, 35.5)},
    {"id": "oil-center-1954", "region": "kern-county", "name": "Oil Center", "year": 1954, "scale": 24000, "url": BASE + "CA_Oil%20Center_293660_1954_24000_geo.tif", "bbox": (-119.0, 35.375, -118.875, 35.5)},
    {"id": "north-of-oildale-1954", "region": "kern-county", "name": "North of Oildale", "year": 1954, "scale": 24000, "url": BASE + "CA_North%20of%20Oildale_293588_1954_24000_geo.tif", "bbox": (-119.125, 35.5, -119.0, 35.625)},
    {"id": "fellows-1950", "region": "kern-county", "name": "Fellows", "year": 1950, "scale": 24000, "url": BASE + "CA_Fellows_290493_1950_24000_geo.tif", "bbox": (-119.625, 35.125, -119.5, 35.25)},
    {"id": "taft-1950", "region": "kern-county", "name": "Taft", "year": 1950, "scale": 24000, "url": BASE + "CA_Taft_300777_1950_24000_geo.tif", "bbox": (-119.5, 35.125, -119.375, 35.25)},
    {"id": "maricopa-1950", "region": "kern-county", "name": "Maricopa", "year": 1950, "scale": 24000, "url": BASE + "CA_Maricopa_101020_1950_24000_geo.tif", "bbox": (-119.5, 35.0, -119.375, 35.125)},
    {"id": "reward-1950", "region": "kern-county", "name": "Reward", "year": 1950, "scale": 24000, "url": BASE + "CA_Reward_294641_1950_24000_geo.tif", "bbox": (-119.75, 35.25, -119.625, 35.375)},
    {"id": "east-elk-hills-1954", "region": "kern-county", "name": "East Elk Hills", "year": 1954, "scale": 24000, "url": BASE + "CA_East%20Elk%20Hills_290153_1954_24000_geo.tif", "bbox": (-119.5, 35.25, -119.375, 35.375)},
    # Los Angeles Basin
    {"id": "long-beach-1949", "region": "los-angeles", "name": "Long Beach", "year": 1949, "scale": 24000, "url": BASE + "CA_Long%20Beach_292492_1949_24000_geo.tif", "bbox": (-118.25, 33.733, -118.125, 33.875)},
    {"id": "torrance-1951", "region": "los-angeles", "name": "Torrance", "year": 1951, "scale": 24000, "url": BASE + "CA_Torrance_300909_1951_24000_geo.tif", "bbox": (-118.375, 33.75, -118.25, 33.875)},
    {"id": "inglewood-1952", "region": "los-angeles", "name": "Inglewood", "year": 1952, "scale": 24000, "url": BASE + "CA_Inglewood_291571_1952_24000_geo.tif", "bbox": (-118.375, 33.875, -118.25, 34.0)},
    {"id": "beverly-hills-1950", "region": "los-angeles", "name": "Beverly Hills", "year": 1950, "scale": 24000, "url": BASE + "CA_Beverly%20Hills_288350_1950_24000_geo.tif", "bbox": (-118.5, 34.0, -118.375, 34.125)},
    {"id": "hollywood-1953", "region": "los-angeles", "name": "Hollywood", "year": 1953, "scale": 24000, "url": BASE + "CA_Hollywood_291373_1953_24000_geo.tif", "bbox": (-118.375, 34.0, -118.25, 34.125)},
    {"id": "los-angeles-1953", "region": "los-angeles", "name": "Los Angeles", "year": 1953, "scale": 24000, "url": BASE + "CA_Los%20Angeles_292551_1953_24000_geo.tif", "bbox": (-118.25, 34.0, -118.125, 34.125)},
    {"id": "whittier-1951", "region": "los-angeles", "name": "Whittier", "year": 1951, "scale": 24000, "url": BASE + "CA_Whittier_301362_1951_24000_geo.tif", "bbox": (-118.125, 33.875, -118.0, 34.0)},
    {"id": "south-gate-1952", "region": "los-angeles", "name": "South Gate", "year": 1952, "scale": 24000, "url": BASE + "CA_South%20gate_466407_1952_24000_geo.tif", "bbox": (-118.25, 33.875, -118.125, 34.0)},
    {"id": "la-habra-1952", "region": "los-angeles", "name": "La Habra", "year": 1952, "scale": 24000, "url": BASE + "CA_La%20Habra_291967_1952_24000_geo.tif", "bbox": (-118.0, 33.875, -117.875, 34.0)},
    {"id": "yorba-linda-1950", "region": "los-angeles", "name": "Yorba Linda", "year": 1950, "scale": 24000, "url": BASE + "CA_Yorba%20Linda_301455_1950_24000_geo.tif", "bbox": (-117.875, 33.875, -117.75, 34.0)},
    {"id": "newport-beach-1951", "region": "los-angeles", "name": "Newport Beach", "year": 1951, "scale": 24000, "url": BASE + "CA_Newport%20Beach_466031_1951_24000_geo.tif", "bbox": (-118.0, 33.583, -117.875, 33.75)},
    {"id": "seal-beach-1950", "region": "los-angeles", "name": "Seal Beach", "year": 1950, "scale": 24000, "url": BASE + "CA_Seal%20Beach_300379_1950_24000_geo.tif", "bbox": (-118.125, 33.625, -118.0, 33.75)},
    {"id": "los-alamitos-1950", "region": "los-angeles", "name": "Los Alamitos", "year": 1950, "scale": 24000, "url": BASE + "CA_Los%20Alamitos_292536_1950_24000_geo.tif", "bbox": (-118.125, 33.75, -118.0, 33.875)},
    {"id": "redondo-beach-1951", "region": "los-angeles", "name": "Redondo Beach", "year": 1951, "scale": 24000, "url": BASE + "CA_Redondo%20Beach_294598_1951_24000_geo.tif", "bbox": (-118.5, 33.733, -118.375, 33.875)},
    {"id": "venice-1950", "region": "los-angeles", "name": "Venice", "year": 1950, "scale": 24000, "url": BASE + "CA_Venice_301115_1950_24000_geo.tif", "bbox": (-118.5, 33.875, -118.375, 34.0)},
]

# California Geologic Energy Management Division (CalGEM) public well registry.
REGISTRY_URL = "https://gis.conservation.ca.gov/server/rest/services/WellSTAR/Wells/MapServer/0/query"

# A detection counts as a registry match when it lies within this distance of
# a registry well. 40 m covers symbol placement error at 1:24,000 (about 1.7 mm
# on paper) plus registry coordinate error.
MATCH_RADIUS_M = 40.0
