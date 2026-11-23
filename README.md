# CH4NGES

Find forgotten oil and gas wells on historical maps, prove which ones leak
methane, and track them until they are sealed. Prototype by team CHINAR for
the Global Sustainability Challenge 2026–27.

```
web/   Next.js 16 · the app (Explore, Detector, Field, Monitoring, Impact)
api/   Laravel 13 · wells, visits, devices, alerts, exports (SQLite locally)
ml/    Python · USGS map pipeline, detector service, Sentinel simulator
docs/  DATA.md (sources, licences, what the numbers mean) · STYLE.md
```

## Run it

```bash
make setup          # once
make pipeline       # once: real USGS sheets + CalGEM registry, ~10 min
make api            # terminal 1: seed + serve on :8042
make ml             # terminal 2: detector service on :8043
make web            # terminal 3: open http://localhost:3040
make sim            # optional: live readings from the simulated bench units
make test           # PHPUnit, pytest, TypeScript
```

Sign in with a demo role (one click). Never add `laravel-lang/*` packages.

## What is real

- **Wells:** nine USGS sheets from 1950 to 1954 over the Kern River, Kern Front,
  Midway-Sunset and Elk Hills oil fields (California), read by the detector and
  checked against the CalGEM state registry. Risk uses today's buildings and
  water from OpenStreetMap.
- **Absheron:** no open well records exist. OpenStreetMap maps 3 wells, SOCAR
  publishes no registry, and the open collections of Soviet 1:50,000 sheets do
  not include the oil-field sheets (K-39-124-Г, K-39-125-В, K-39-136-Б). The one
  open Absheron sheet (K-39-125-А, Buzovna, surveyed 1912) predates the field.
  Absheron opens on today's satellite imagery and gains wells as sheets are added.
- **Not real yet:** Sentinel readings. Monitoring shows simulated bench units
  (`SIM-01` to `SIM-06`) running the device's scenarios; they are not attached
  to any well and are labelled "Simulated".
- **Entered by you:** site visits, status decisions and plugging records.

## Demo script (3 minutes)

1. Sign in as **Regulator**. Explore opens on Kern County.
2. Turn on **1954 map**, zoom into the field: the old sheet lines up with today's streets.
3. Click an amber well (try `KC-00014`): the 1954 symbol next to today's satellite image, risk 84 (63 m from homes, 74 m from water).
4. **Detector**: 96 % matched vs 18 % random. Zoom in and press **Scan this view**: the detector runs live.
5. **Field** (as Field engineer, on a phone): pick a well, type the chamber readings, the leak rate appears as you type.
6. **Monitoring** (simulated bench): run `make spike`; a critical alert appears within seconds.
7. **Impact**: from map symbols to candidates, and what sealing them would avoid; export the inventory as CSV.
