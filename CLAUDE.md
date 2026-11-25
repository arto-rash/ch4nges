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
- Leads (live since 25 Nov 2026): 37 USGS 1:24,000 sheets (1943–1972), 8 US oil
  regions: Los Angeles Basin, Kern County, Ventura, Coalinga (CalGEM, 40 m) and
  Texas, Oklahoma, Kansas, Ohio (OGIM, 100 m). 13,497 symbols read, 90% next to a
  registered well (random points 1–46%), 306 dismissed by eye, **1,006 wells off the
  record**. Sheets where the detector matched under 60 % were dropped (Pennsylvania
  1960s sheets, Santa Maria 1947, downtown LA...).
- World layer (PMTiles, `ml/pipeline/world_wells.py`): 4,596,399 registered wells in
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
  `deploy/push.sh --fresh` (reseeds the DB from `ml/out`; resets demo visits); world
  tiles go up with `deploy/push-tiles.sh`. The server needs `ml/out` and the raw
  sheets in `ml/data/sheets` (the live "scan this area" detector reads them), not the
  OGIM, Geofabrik or cache folders (push.sh skips those). Server credentials live outside the repo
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

## Status (25 Nov 2026)
- YouTube video finished: `~/Downloads/ch4nges-video.mp4` (1:55, 1080p 25 fps,
  burned-in captions, voice-over). Its home-page frames show the older 651 figure;
  the narration says "over 600", which still holds.
- Deck: the team's latest is `~/Downloads/CHİNAR CH4NGES new.pptx` (46 slides,
  Century Gothic). A teammate is applying a fix list: add the working prototype
  (live numbers above, screenshots, QR to ch4nges.com, video link), rename "Lost
  Wells Finder"/"LWF" to CH4NGES everywhere (incl. images and notes), fix ±7% range,
  "four gases", the EU Art. 18 claim and the 72% source, add reference links.
  GSC rules: the team writes the submission; AI use must be disclosed.
- GSC Phase 1: the organisers' 21 Nov email said "Deadline Extended: November 24 |
  11:59 PM UTC", but the platform closed earlier (dashboard showed 22 Nov, "Did not
  pass this step"). Staff now say 11:59 AM. The team has emailed
  contact@globalsustainabilitychallenge.org and is waiting for a decision.
