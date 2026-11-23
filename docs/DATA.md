# Data and licences

| Data | Source | Licence | Used for |
|---|---|---|---|
| Historical topographic maps, 1954, 1:24,000: Oildale, Oil Center, North of Oildale (CA) | USGS Historical Topographic Map Collection, The National Map | Public domain (US Government) | Detector input and the map overlay |
| Oil and gas well registry, Kern County | California Geologic Energy Management Division (CalGEM) WellSTAR, ArcGIS REST service | Public record | Ground truth: matching detections, recall |
| Buildings and surface water | OpenStreetMap via Overpass API | ODbL, © OpenStreetMap contributors | Risk factors (distance to homes and water) |
| Base map tiles | OpenFreeMap | Free, © OpenStreetMap contributors | Explore map |
| Satellite imagery | Esri World Imagery (Esri, Maxar, Earthstar Geographics) | Esri terms; needs an Esri licence for production use | Dossier "today" view |
| Sign-in photo | "Oil Well at Sunset" by Jan Zakelj, Pexels (photo 16862261), colour-graded | Pexels licence (free to use and modify) | Sign-in screen |
| Soviet 1:50,000 sheet K-39-125-А Buzovna (surveyed 1912, printed 1931) | Indiana University Libraries, Russian Military Topographic Map Collection (via the BTAA Geoportal) | Public domain per the collection | Checked for Absheron; shows no wells (predates the field) |
| Sentinel readings | Simulated bench units, `ml/sim/sentinel.py` | Ours | Monitoring demo, labelled "Simulated", not attached to any well |

## Absheron: what would unlock real wells
Soviet General Staff 1:50,000 sheets K-39-124-Г (Balakhani, Sabunchu, Ramana),
K-39-125-В (Surakhani) and K-39-136-Б (Bibiheybat) show the oil fields with
well symbols. None is in an open collection we could reach. With scans of
those sheets the pipeline needs a georeferencing step (SK-42 corners) and a
detector for the Soviet well symbol.

## Datums
The 1954 sheets are NAD27 (polyconic). Everything in the app is WGS84. The
NAD27 to WGS84 shift in Kern County is about 84 m, larger than the 40 m match
radius, so every conversion goes through PROJ with the sheet's own CRS.

## What the detector numbers mean
- **Matched**: share of detected symbols with a registry well within 40 m.
- **Random baseline**: the same measure for random points on the sheet. The gap between the two is the signal.
- **Found of pre-1953 wells**: registry wells drilled before 1953 with a detection within 40 m. A lower bound on recall: many old wells were plugged before 1954 and left off the map, and 58 % of registry wells here have no drilling date.
- **No registered well nearby**: the candidates. On a visual check nearly all are clean well symbols; a few are letters (the "o" in "Radio Station"). They are leads for a site visit, not proof.
