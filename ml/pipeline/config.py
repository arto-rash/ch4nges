"""Shared settings for the CH4NGES map pipeline.

USGS 1:24,000 quadrangles printed 1947 to 1959 over Californian oil regions,
all covered by the CalGEM well registry:

- Kern County: the Kern River, Kern Front, Midway-Sunset and Elk Hills
  fields. Berkeley Lab validated its own lost-well detector here, so results
  can be compared with published work.
- Los Angeles Basin: Long Beach, Signal Hill, Wilmington, Torrance,
  Inglewood, Beverly Hills, Salt Lake, Los Angeles City, Whittier, Brea-Olinda,
  Huntington Beach and Seal Beach, where old wells sit among homes.
- Ventura (Ventura Avenue, Rincon), Coalinga, and Kern's west side (Lost Hills,
  Belridge, McKittrick). Sheets where the detector matched the registry under
  60 % were left out; each is noted below.

The bounding boxes are the quadrangle extents published by The National Map.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SHEETS_DIR = DATA / "sheets"
OUT = ROOT / "out"
REGISTRY_FILE = DATA / "registry.geojson"
# EDF's OGIM database: the well registry for sheets outside California
OGIM_FILE = DATA / "ogim" / "OGIM_v3.0.gpkg"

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
    # Los Angeles Basin. Downtown Los Angeles (1953), South Gate (1952) and
    # Redondo Beach (1951) were tried and left out: they hold few wells, and the
    # detector matched the registry 0 to 32 % there, so their leads were noise.
    {"id": "long-beach-1949", "region": "los-angeles", "name": "Long Beach", "year": 1949, "scale": 24000, "url": BASE + "CA_Long%20Beach_292492_1949_24000_geo.tif", "bbox": (-118.25, 33.733, -118.125, 33.875)},
    {"id": "torrance-1951", "region": "los-angeles", "name": "Torrance", "year": 1951, "scale": 24000, "url": BASE + "CA_Torrance_300909_1951_24000_geo.tif", "bbox": (-118.375, 33.75, -118.25, 33.875)},
    {"id": "inglewood-1952", "region": "los-angeles", "name": "Inglewood", "year": 1952, "scale": 24000, "url": BASE + "CA_Inglewood_291571_1952_24000_geo.tif", "bbox": (-118.375, 33.875, -118.25, 34.0)},
    {"id": "beverly-hills-1950", "region": "los-angeles", "name": "Beverly Hills", "year": 1950, "scale": 24000, "url": BASE + "CA_Beverly%20Hills_288350_1950_24000_geo.tif", "bbox": (-118.5, 34.0, -118.375, 34.125)},
    {"id": "hollywood-1953", "region": "los-angeles", "name": "Hollywood", "year": 1953, "scale": 24000, "url": BASE + "CA_Hollywood_291373_1953_24000_geo.tif", "bbox": (-118.375, 34.0, -118.25, 34.125)},
    {"id": "whittier-1951", "region": "los-angeles", "name": "Whittier", "year": 1951, "scale": 24000, "url": BASE + "CA_Whittier_301362_1951_24000_geo.tif", "bbox": (-118.125, 33.875, -118.0, 34.0)},
    {"id": "la-habra-1952", "region": "los-angeles", "name": "La Habra", "year": 1952, "scale": 24000, "url": BASE + "CA_La%20Habra_291967_1952_24000_geo.tif", "bbox": (-118.0, 33.875, -117.875, 34.0)},
    {"id": "yorba-linda-1950", "region": "los-angeles", "name": "Yorba Linda", "year": 1950, "scale": 24000, "url": BASE + "CA_Yorba%20Linda_301455_1950_24000_geo.tif", "bbox": (-117.875, 33.875, -117.75, 34.0)},
    {"id": "newport-beach-1951", "region": "los-angeles", "name": "Newport Beach", "year": 1951, "scale": 24000, "url": BASE + "CA_Newport%20Beach_466031_1951_24000_geo.tif", "bbox": (-118.0, 33.583, -117.875, 33.75)},
    {"id": "seal-beach-1950", "region": "los-angeles", "name": "Seal Beach", "year": 1950, "scale": 24000, "url": BASE + "CA_Seal%20Beach_300379_1950_24000_geo.tif", "bbox": (-118.125, 33.625, -118.0, 33.75)},
    {"id": "los-alamitos-1950", "region": "los-angeles", "name": "Los Alamitos", "year": 1950, "scale": 24000, "url": BASE + "CA_Los%20Alamitos_292536_1950_24000_geo.tif", "bbox": (-118.125, 33.75, -118.0, 33.875)},
    {"id": "venice-1950", "region": "los-angeles", "name": "Venice", "year": 1950, "scale": 24000, "url": BASE + "CA_Venice_301115_1950_24000_geo.tif", "bbox": (-118.5, 33.875, -118.375, 34.0)},
    # Kern County west side
    {"id": "lost-hills-1953", "region": "kern-county", "name": "Lost Hills", "year": 1953, "scale": 24000, "url": BASE + "CA_Lost%20Hills_292589_1953_24000_geo.tif", "bbox": (-119.75, 35.5, -119.625, 35.625)},
    {"id": "belridge-1953", "region": "kern-county", "name": "Belridge", "year": 1953, "scale": 24000, "url": BASE + "CA_Belridge_288304_1953_24000_geo.tif", "bbox": (-119.75, 35.375, -119.625, 35.5)},
    {"id": "mckittrick-summit-1959", "region": "kern-county", "name": "McKittrick Summit", "year": 1959, "scale": 24000, "url": BASE + "CA_Mc%20Kittrick%20Summit_292831_1959_24000_geo.tif", "bbox": (-119.875, 35.25, -119.75, 35.375)},
    # Ventura basin: Ventura Avenue and Rincon. Saticoy, Santa Paula, Ojai, Fillmore
    # and Piru (1951-52) were tried and left out: the detector matched only 19 to
    # 58 % of their symbols to the registry.
    {"id": "ventura-1951", "region": "ventura", "name": "Ventura", "year": 1951, "scale": 24000, "url": BASE + "CA_Ventura_301128_1951_24000_geo.tif", "bbox": (-119.375, 34.25, -119.25, 34.375)},
    {"id": "pitas-point-1950", "region": "ventura", "name": "Pitas Point", "year": 1950, "scale": 24000, "url": BASE + "CA_Pitas%20Point_294187_1950_24000_geo.tif", "bbox": (-119.5, 34.25, -119.375, 34.375)},
    # Santa Maria basin (Orcutt, Casmalia, Guadalupe, Cat Canyon, Lompoc, all 1947)
    # was tried and left out: 14 to 32 % matched, so the 1947 sheets need their own
    # symbol model before their leads mean anything.
    # Coalinga. Kreyenhagen Hills, Kettleman Plain and La Cima were tried and left
    # out (0 to 51 % matched).
    {"id": "coalinga-1956", "region": "coalinga", "name": "Coalinga", "year": 1956, "scale": 24000, "url": BASE + "CA_Coalinga_302755_1956_24000_geo.tif", "bbox": (-120.375, 36.125, -120.25, 36.25)},
    {"id": "guijarral-hills-1956", "region": "coalinga", "name": "Guijarral Hills", "year": 1956, "scale": 24000, "url": BASE + "CA_Guijarral%20Hills_100661_1956_24000_geo.tif", "bbox": (-120.25, 36.125, -120.125, 36.25)},
    # Beyond California: famous historic fields, checked against the state registries in OGIM.
    {"id": "midwest-city-1956", "region": "oklahoma", "registry": "ogim", "name": "Midwest City", "year": 1956, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OK/OK_Midwest%20City_706369_1956_24000_geo.tif", "bbox": (-97.5, 35.375, -97.375, 35.5)},  # Oklahoma City field
    {"id": "seminole-1972", "region": "oklahoma", "registry": "ogim", "name": "Seminole", "year": 1972, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OK/OK_Seminole_706772_1972_24000_geo.tif", "bbox": (-96.75, 35.125, -96.625, 35.25)},  # Seminole
    {"id": "drumright-1975", "region": "oklahoma", "registry": "ogim", "name": "Drumright", "year": 1975, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OK/OK_Drumright_705775_1975_24000_geo.tif", "bbox": (-96.625, 35.875, -96.5, 36.0)},  # Cushing-Drumright
    {"id": "sapulpa-south-1958", "region": "oklahoma", "registry": "ogim", "name": "Sapulpa South", "year": 1958, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OK/OK_Sapulpa%20South_801020_1958_24000_geo.tif", "bbox": (-96.125, 35.875, -96.0, 36.0)},  # Glenn Pool
    {"id": "healdton-1969", "region": "oklahoma", "registry": "ogim", "name": "Healdton", "year": 1969, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OK/OK_Healdton_706027_1969_24000_geo.tif", "bbox": (-97.5, 34.125, -97.375, 34.25)},  # Healdton
    {"id": "oklahoma-city-1956", "region": "oklahoma", "registry": "ogim", "name": "Oklahoma City", "year": 1956, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OK/OK_Oklahoma%20City_706494_1956_24000_geo.tif", "bbox": (-97.625, 35.375, -97.5, 35.5)},  # Oklahoma City west
    {"id": "beaumont-east-1943", "region": "texas", "registry": "ogim", "name": "Beaumont East", "year": 1943, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/TX/TX_Beaumont%20East_105794_1943_24000_geo.tif", "bbox": (-94.125, 30.0, -94.0, 30.125)},  # Spindletop
    {"id": "cedar-bayou-1943", "region": "texas", "registry": "ogim", "name": "Cedar Bayou", "year": 1943, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/TX/TX_Cedar%20Bayou_106632_1943_24000_geo.tif", "bbox": (-95.0, 29.75, -94.875, 29.875)},  # Goose Creek
    {"id": "kilgore-ne-1971", "region": "texas", "registry": "ogim", "name": "Kilgore NE", "year": 1971, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/TX/TX_Kilgore%20NE_109994_1971_24000_geo.tif", "bbox": (-94.875, 32.375, -94.75, 32.5)},  # East Texas, Kilgore
    {"id": "burkburnett-1972", "region": "texas", "registry": "ogim", "name": "Burkburnett", "year": 1972, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/TX/TX_Burkburnett_105341_1972_24000_geo.tif", "bbox": (-98.625, 34.0, -98.5, 34.125)},  # Burkburnett
    {"id": "corsicana-1965", "region": "texas", "registry": "ogim", "name": "Corsicana", "year": 1965, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/TX/TX_Corsicana_108870_1965_24000_geo.tif", "bbox": (-96.5, 32.0, -96.375, 32.125)},  # Corsicana
    {"id": "ranger-1966", "region": "texas", "registry": "ogim", "name": "Ranger", "year": 1966, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/TX/TX_Ranger_115085_1966_24000_geo.tif", "bbox": (-98.75, 32.375, -98.625, 32.5)},  # Ranger
    {"id": "el-dorado-sw-1961", "region": "kansas", "registry": "ogim", "name": "El Dorado SW", "year": 1961, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/KS/KS_El%20Dorado%20SW_801736_1961_24000_geo.tif", "bbox": (-97.0, 37.75, -96.875, 37.875)},  # El Dorado
    {"id": "augusta-1961", "region": "kansas", "registry": "ogim", "name": "Augusta", "year": 1961, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/KS/KS_Augusta_801565_1961_24000_geo.tif", "bbox": (-97.0, 37.625, -96.875, 37.75)},  # Augusta
    {"id": "bradford-1969", "region": "pennsylvania", "registry": "ogim", "name": "Bradford", "year": 1969, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/PA/PA_Bradford_170433_1969_24000_geo.tif", "bbox": (-78.75, 41.875, -78.625, 42.0)},  # Bradford
    {"id": "oil-city-1963", "region": "pennsylvania", "registry": "ogim", "name": "Oil City", "year": 1963, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/PA/PA_Oil%20City_171409_1963_24000_geo.tif", "bbox": (-79.75, 41.375, -79.625, 41.5)},  # Oil City
    {"id": "titusville-north-1968", "region": "pennsylvania", "registry": "ogim", "name": "Titusville North", "year": 1968, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/PA/PA_Titusville%20North_222192_1968_24000_geo.tif", "bbox": (-79.75, 41.625, -79.625, 41.75)},  # Titusville
    {"id": "cairo-1960", "region": "ohio", "registry": "ogim", "name": "Cairo", "year": 1960, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OH/OH_Cairo_224255_1960_24000_geo.tif", "bbox": (-84.125, 40.75, -84.0, 40.875)},  # Lima
    {"id": "findlay-1960", "region": "ohio", "registry": "ogim", "name": "Findlay", "year": 1960, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OH/OH_Findlay_225047_1960_24000_geo.tif", "bbox": (-83.75, 41.0, -83.625, 41.125)},  # Findlay
    {"id": "new-matamoras-1960", "region": "west-virginia", "registry": "ogim", "name": "New Matamoras", "year": 1960, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/OH/OH_New%20Matamoras_227656_1960_24000_geo.tif", "bbox": (-81.125, 39.5, -81.0, 39.625)},  # Sistersville
    {"id": "petroleum-1957", "region": "west-virginia", "registry": "ogim", "name": "Petroleum", "year": 1957, "scale": 24000, "url": "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/WV/WV_Petroleum_701265_1957_24000_geo.tif", "bbox": (-81.375, 39.125, -81.25, 39.25)},  # Volcano
]

# California Geologic Energy Management Division (CalGEM) public well registry.
REGISTRY_URL = "https://gis.conservation.ca.gov/server/rest/services/WellSTAR/Wells/MapServer/0/query"

# A detection counts as a registry match when it lies within this distance of
# a registry well. 40 m covers symbol placement error at 1:24,000 (about 1.7 mm
# on paper) plus registry coordinate error.
MATCH_RADIUS_M = 40.0
