# CH4NGES: three services on fixed local ports.
#   web  Next.js        http://localhost:3040   (the only one you open)
#   api  Laravel        http://127.0.0.1:8042  (reached through web's /api proxy)
#   ml   FastAPI        http://127.0.0.1:8043  (reached only by the api)

.PHONY: setup pipeline api ml web sim spike test

setup:
	cd api && composer install && cp -n .env.example .env && php artisan key:generate && touch database/database.sqlite
	cd ml && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
	cd web && npm install

# Download 9 USGS sheets + the CalGEM registry, detect symbols, score risk (about 25 min).
pipeline:
	cd ml && .venv/bin/python -m pipeline.fetch && .venv/bin/python -m pipeline.run && .venv/bin/python -m pipeline.evaluate && .venv/bin/python -m pipeline.risk kern-county && .venv/bin/python -m pipeline.risk_overture los-angeles

# Worldwide registered wells (OGIM) as PMTiles; needs ml/data/ogim/OGIM_v3.0.gpkg and tippecanoe.
world-tiles:
	mkdir -p ml/out/tiles web/public/tiles
	cd ml && .venv/bin/python -m pipeline.world_wells data/ogim/OGIM_v3.0.gpkg out/tiles | tippecanoe -o out/tiles/wells.pmtiles -l wells -Z1 -z13 -B 13 --drop-densest-as-needed --extend-zooms-if-still-dropping --maximum-tile-bytes=600000 -r1 --force -q
	cd ml && .venv/bin/python -m pipeline.world_infra data/ogim/OGIM_v3.0.gpkg out/tiles | tippecanoe -o out/tiles/infra.pmtiles -Z1 -z11 --drop-densest-as-needed --coalesce-densest-as-needed --extend-zooms-if-still-dropping --maximum-tile-bytes=500000 --simplification=4 --force -q
	cp ml/out/tiles/*.pmtiles ml/out/tiles/*-stats.json web/public/tiles/

api:
	cd ml && .venv/bin/python -m sim.sentinel seed
	cd api && php artisan migrate:fresh --seed && PHP_CLI_SERVER_WORKERS=4 php artisan serve --port=8042

ml:
	cd ml && ML_TOKEN=local-dev-token .venv/bin/uvicorn service.app:app --port 8043

web:
	cd web && npx next dev --port 3040

# Simulated bench readings every few seconds, so Monitoring moves during a demo.
sim:
	cd ml && .venv/bin/python -m sim.sentinel live

# One sudden leak on bench unit SIM-03: an alert appears within seconds.
spike:
	cd ml && .venv/bin/python -m sim.sentinel spike SIM-03

test:
	cd api && php artisan test
	cd ml && .venv/bin/python -m pytest -q tests
	cd web && npx tsc --noEmit
