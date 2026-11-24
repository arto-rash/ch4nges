# CH4NGES: context for Claude sessions

Team CHINAR (Azerbaijan) entry for the Global Sustainability Challenge 2026–27.
Live at https://ch4nges.com. Find forgotten oil and gas wells on historical maps,
prove which ones leak methane, track them until sealed.

## How it works
1. **Detector** (`ml/pipeline`): reads USGS 1:24,000 historical topo sheets
   (1943–1972), finds well symbols (ink mask, ring template, shape checks,
   HistGradientBoosting classifier), checks each against the state registry.
   Symbol with no registered well within 40 m (California, CalGEM) or 100 m
   (other states, OGIM registries placed from land descriptions) = a **lead**.
   Every lead was checked by eye; lettering and buildings are kept as
   "dismissed" with a reason (`ml/out/review.json`).
2. **Risk** (0–100): detector confidence, distance to nearest registered well,
   to buildings and to surface water (Overture or OpenStreetMap).
3. **Field**: a field engineer visits, measures gas, runs a chamber test
   (Q = V·ρ·ΔC/Δt, g/h). **Monitoring**: Sentinel ESP32 sensor (the team's own
   device design), simulated bench units for now, always labelled "Simulated".
   **Impact**: measured vs modelled methane avoided, never added together.

## Data (see docs/DATA.md for licences)
- Leads: California (Kern County, Los Angeles Basin, Ventura, Coalinga),
  Oklahoma, Texas, Kansas. Sheets where the detector matched under 60 % were
  dropped (Pennsylvania 1960s sheets, Santa Maria 1947, downtown LA...).
- World layer (PMTiles, `ml/pipeline/world_wells.py`): ~4.6 M registered wells in
  78 countries from EDF OGIM v3.0 + OpenStreetMap (51 countries without a
  registry, incl. 731 in Azerbaijan) + Spain MITECO, Portugal DGEG, Colombia ANH,
  South Africa PASA. Plus OGIM oil fields, offshore platforms, 2024 gas flares.
- Azerbaijan: no open well registry. Absheron shows fields, platforms, OSM wells.
  Open decision for the user: Soviet 1:100,000 sheets K-39-124/125/136
  (maps.vlasenko.net, 1987) draw Absheron wells but licence is unclear and they
  need georeferencing. Indonesia's ESDM holds 45,095 community wells unpublished
  (formal request needed).

## Stack, run, deploy
- `web/` Next.js 16 (read web/AGENTS.md), `api/` Laravel 13 + Sanctum (SQLite),
  `ml/` Python. `make setup / pipeline / api / ml / web / test`.
- Push to `main` → GitHub Actions tests and deploys code to the Fermachi server
  (supervisor group `ch4nges:*`, nginx). New pipeline data needs
  `deploy/push.sh --fresh` (reseeds the DB; resets demo visits); world tiles go
  up with `deploy/push-tiles.sh`. Server credentials live outside the repo
  (`../fermachi/backend/.env.server`); never commit secrets or print them.
- Domain ch4nges.com on Cloudflare (DNS only); www and the old
  ch4nges.artoghrul.com 301 to it.

## Design ("Cinematic", docs/STYLE.md)
Jost light, big thin numerals, square hairline surfaces, one amber accent
(amber = CH4NGES candidates only), solid white text over the 1898 Michon Baku
film ("the first film shot in Azerbaijan"). The owner rejects anything that
looks AI-made: no serif, no Inter/Manrope, no glowing chips, no small helper
text everywhere, no codes like SN-0002, no em-dashes in UI copy. No fake data;
anything simulated is labelled. Show options when design is undecided.

## Owner preferences
Wants lots of real data and global coverage, quick progress updates, and
honest numbers. Search in local languages when hunting for data.
