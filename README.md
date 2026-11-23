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
make sim            # optional: live Sentinel readings
make test           # PHPUnit, pytest, TypeScript
```

Sign in with a demo role (one click). Never add `laravel-lang/*` packages.

## What is real and what is demo

- **Real:** three 1954 USGS sheets of the Kern River oil fields, 31,204 CalGEM
  registry wells, 2,561 detected well symbols (96 % within 40 m of a registry
  well, against 18 % for random points) and 103 symbols with no registered
  well nearby, ranked by distance to today's buildings and water.
- **Demo data:** everything in the Absheron region (wells, site visits, six
  Sentinel nodes and their alerts). Labelled in the app.

## Demo script (3 minutes)

1. Sign in as **Regulator**. Explore opens on Kern County.
2. Turn on **1954 map**, zoom into the field: the old sheet lines up with today's streets.
3. Click an amber well (try `KC-00014`): the 1954 symbol next to today's satellite image, risk 84 (63 m from homes, 74 m from water).
4. **Detector**: 96 % matched vs 18 % random. Zoom in and press **Scan this view**: the detector runs live.
5. **Field** (as Field engineer, on a phone): pick a well, type the chamber readings, the leak rate appears as you type.
6. **Monitoring**: run `make spike`; a critical alert appears within seconds.
7. **Impact**: from 2,561 symbols to sealed wells; export the inventory as CSV.
