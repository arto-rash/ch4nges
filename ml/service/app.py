"""CH4NGES detector service.

Only the Laravel API calls this service, with the shared internal token.
  GET  /health
  GET  /crop?sheet=&row=&col=&size=   PNG crop of the original scan around a symbol
  POST /detect                          live detection inside a lon/lat box on a sheet

Run: uvicorn service.app:app --port 8043
"""

from __future__ import annotations

import io
import os
from functools import lru_cache

import joblib
import numpy as np
import rasterio
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import Response
from PIL import Image
from pydantic import BaseModel
from rasterio.warp import transform, transform_bounds

from pipeline.config import OUT, SHEETS, SHEETS_DIR
from pipeline.detect import find_candidates, patch_features

TOKEN = os.environ.get("ML_TOKEN", "local-dev-token")
MAX_WINDOW_PX = 2400
app = FastAPI(title="CH4NGES detector", docs_url=None, redoc_url=None)


def _check(token: str | None) -> None:
    if token != TOKEN:
        raise HTTPException(status_code=401, detail="bad_token")


def _sheet(slug: str) -> dict:
    for sheet in SHEETS:
        if sheet["id"] == slug:
            return sheet
    raise HTTPException(status_code=404, detail="unknown_sheet")


@lru_cache(maxsize=1)
def _classifier():
    path = OUT / "classifier.joblib"
    return joblib.load(path) if path.exists() else None


@app.get("/health")
def health() -> dict:
    return {"ok": True, "sheets": [s["id"] for s in SHEETS], "classifier": _classifier() is not None}


@app.get("/crop")
def crop(sheet: str, row: int, col: int, size: int = 120, x_internal_token: str | None = Header(default=None)) -> Response:
    _check(x_internal_token)
    _sheet(sheet)
    size = max(32, min(size, 400))
    half = size // 2
    with rasterio.open(SHEETS_DIR / f"{sheet}.tif") as src:
        window = rasterio.windows.Window(col - half, row - half, size, size)
        rgb = src.read(window=window, boundless=True, fill_value=255).transpose(1, 2, 0)
    image = Image.fromarray(rgb).resize((size * 3, size * 3), Image.LANCZOS)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG", optimize=True)
    return Response(buffer.getvalue(), media_type="image/png", headers={"Cache-Control": "public, max-age=86400"})


class DetectRequest(BaseModel):
    sheet: str
    west: float
    south: float
    east: float
    north: float


@app.post("/detect")
def detect(body: DetectRequest, x_internal_token: str | None = Header(default=None)) -> dict:
    _check(x_internal_token)
    sheet = _sheet(body.sheet)
    with rasterio.open(SHEETS_DIR / f"{sheet['id']}.tif") as src:
        left, bottom, right, top = transform_bounds("EPSG:4326", src.crs, body.west, body.south, body.east, body.north)
        row_top, col_left = src.index(left, top)
        row_bottom, col_right = src.index(right, bottom)
        r0, r1 = sorted((max(0, row_top), min(src.height, row_bottom)))
        c0, c1 = sorted((max(0, col_left), min(src.width, col_right)))
        if (r1 - r0) < 40 or (c1 - c0) < 40:
            raise HTTPException(status_code=422, detail="area_too_small")
        if (r1 - r0) > MAX_WINDOW_PX or (c1 - c0) > MAX_WINDOW_PX:
            raise HTTPException(status_code=422, detail="area_too_large")
        rgb = src.read(window=rasterio.windows.Window(c0, r0, c1 - c0, r1 - r0)).transpose(1, 2, 0)
        cands = find_candidates(rgb)
        clf = _classifier()
        results = []
        if cands:
            feats = np.array([patch_features(np.pad(rgb, ((20, 20), (20, 20), (0, 0)), constant_values=255), c.row + 20, c.col + 20) for c in cands])
            conf = clf.predict_proba(feats)[:, 1] if clf is not None else np.full(len(cands), 0.5)
            rows = np.array([c.row + r0 for c in cands])
            cols = np.array([c.col + c0 for c in cands])
            xs, ys = rasterio.transform.xy(src.transform, rows, cols)
            lons, lats = transform(src.crs, "EPSG:4326", list(np.atleast_1d(xs)), list(np.atleast_1d(ys)))
            for i, c in enumerate(cands):
                if conf[i] < 0.5:
                    continue
                results.append({"lon": round(lons[i], 6), "lat": round(lats[i], 6), "row": int(rows[i]), "col": int(cols[i]), "confidence": round(float(conf[i]), 3)})
    return {"sheet": sheet["id"], "pixels": [int(c1 - c0), int(r1 - r0)], "detections": results}
