# Data and licences

| Data | Source | Licence | Used for |
|---|---|---|---|
| Historical topographic maps, 1943–1972, 1:24,000: 37 quadrangles over California (Kern County, Los Angeles Basin, Ventura, Coalinga), Oklahoma (Seminole, Glenn Pool, Healdton), Texas (Spindletop, Corsicana, Burkburnett, East Texas), Kansas (El Dorado, Augusta) and Ohio (Findlay), listed in `ml/pipeline/config.py` | USGS Historical Topographic Map Collection, The National Map | Public domain (US Government) | Detector input and the map overlay |
| Oil and gas well registry, California sheets | California Geologic Energy Management Division (CalGEM) WellSTAR, ArcGIS REST service | Public record | Ground truth: matching detections, recall |
| Registered wells worldwide (about 4.5 million, with status, operator, spud date) | Oil and Gas Infrastructure Mapping database (OGIM) v3.0, Environmental Defense Fund, Zenodo record 22835235; compiled from national and state registries | CC BY 4.0, credit EDF and Omara et al. (2023) | Explore "Registered wells" layer, built by `ml/pipeline/world_wells.py` into PMTiles |
| Buildings and surface water | OpenStreetMap via Overpass API (Kern County); Overture Maps 2026-11-18 buildings and water via DuckDB (other regions, where Overpass is too slow) | ODbL, © OpenStreetMap contributors; Overture: ODbL and CDLA Permissive 2.0 | Risk factors (distance to homes and water) |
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

## Outside California
The other states' registries come from OGIM (EDF), which compiles the state
regulators' well data. Many old wells there are placed from land descriptions
rather than surveyed, so a map symbol counts as registered within 100 m instead
of 40 m; candidates are symbols with no registered well within 100 m. Sheets
where the detector matched under 60 % even at 100 m were left out: all three
Pennsylvania sheets (Bradford, Oil City, Titusville; the 1960s sheets do not
draw the wells), Oklahoma City and Midwest City, Drumright, Ranger, Cairo OH,
and three sheets with almost no symbols. Distances to the registry are
great-circle distances.

## Los Angeles Basin
Twelve 1949–1953 sheets: Long Beach, Torrance, Inglewood, Beverly Hills,
Hollywood, Whittier, La Habra, Yorba Linda, Newport Beach, Seal Beach,
Los Alamitos and Venice. Match rates against CalGEM run 66–93 % with a random
baseline of 1–8 %. Downtown Los Angeles (1953), South Gate (1952) and Redondo
Beach (1951) were tried and dropped: few wells, and 0–32 % matches, so their
leads were lettering and building symbols. Urban sheets print a lot of
lettering, so every Los Angeles lead was checked by eye: 171 of 522 were
lettering, buildings, radio towers or a turning circle and are kept on record
as dismissed (`ml/out/review.json`).

## What the detector numbers mean
- **Matched**: share of detected symbols with a registry well within 40 m.
- **Random baseline**: the same measure for random points on the sheet. The gap between the two is the signal.
- **Found of pre-1953 wells**: registry wells drilled before 1953 with a detection within 40 m. A lower bound on recall: many old wells were plugged before 1954 and left off the map, and 58 % of registry wells here have no drilling date.
- **No registered well nearby**: the candidates. On a visual check nearly all are clean well symbols; a few are letters (the "o" in "Radio Station"). They are leads for a site visit, not proof.
