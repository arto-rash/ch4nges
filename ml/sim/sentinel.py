"""Sentinel node simulator.

Models the measurement cycle from the team's Sentinel design (deck slide 9).
Every 30 minutes: 60 s of ambient air (background), 90 s of cap air (the
resting concentration under the vented cap), then the valve closes for up to
10 minutes and the rise in methane gives the leak rate,

    Q = V · ρ · (dC/dt + k · (C − Cₐ))      (V = 20 L cap, ρ = 0.657 g/L)

The simulated leak rate carries the ±7 % error the team measured in its own
simulation (0.02 to 13 g/h).

Leak rates rise when air pressure falls (a scenario from Forde 2019; the
effect is disputed for real wells, see Riddick), so readings swing around a
well's average. One profile adds sour gas (H₂S), one a sudden spike, one a
residual leak after plugging, and one a weak battery.

    python -m sim.sentinel seed    write two weeks of history for the API seeders
    python -m sim.sentinel live    post a new reading for each device every few seconds
    python -m sim.sentinel spike SIM-03     one sudden leak on one bench unit
"""

from __future__ import annotations

import json
import math
import os
import random
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "api" / "database" / "content"
CAP_L = 20.0
DENSITY = 0.657
AMBIENT_PPM = 2.0
# Air exchange through the open vent between cycles. Sets the resting cap
# level: about 0.5 % at 5 g/h, which matches the two alert thresholds.
VENT_L_PER_H = 1500.0


def pressure(t_hours: float, seed: int) -> float:
    """Synoptic pressure swings of a few days plus a small daily tide, hPa."""
    rnd = random.Random(seed)
    phase = rnd.uniform(0, 2 * math.pi)
    return 1013 + 7 * math.sin(2 * math.pi * t_hours / 96 + phase) + 3 * math.sin(2 * math.pi * t_hours / 37 + phase / 2) + 0.8 * math.sin(2 * math.pi * t_hours / 12)


def reading(device: dict, t_hours: float, when: datetime, rnd: random.Random, boost: float = 1.0) -> dict:
    p = pressure(t_hours, device["seed"])
    base = device["leak_gph"] * boost
    # Falling pressure pulls gas out of the well: about 8 % more flow per hPa below average.
    q = base * max(0.05, 1 + 0.08 * (1013 - p)) * rnd.lognormvariate(0, 0.18)
    if device.get("profile") == "spike" and 150 <= t_hours % 168 <= 153:
        q *= 5.5
    if device.get("profile") == "post_plug":
        q = 0.04 + 0.16 * max(0.0, math.sin(2 * math.pi * t_hours / 72)) * rnd.uniform(0.6, 1.4)
    rest = q / (DENSITY * VENT_L_PER_H)                         # resting cap level, volume fraction
    measured = q * rnd.gauss(1.0, 0.035)                         # ±7 % (2 sigma) from the closed-valve slope
    hour = when.hour + when.minute / 60
    temp = 9 + 7 * math.sin(2 * math.pi * (hour - 9) / 24) + rnd.uniform(-0.6, 0.6)
    solar = max(0.0, math.sin(2 * math.pi * (hour - 6) / 24))
    battery = device["battery"] + 9 * solar - 4 + (-(t_hours / 10) if device.get("profile") == "battery" else 0)
    h2s = 0.0
    if device.get("profile") == "sour":
        # A sour well never reads clean: H2S sits around 7 ppm and crosses the
        # 10 ppm limit when the pressure drops.
        h2s = max(1.5, 7.2 + 0.55 * (1013 - p) + rnd.uniform(-1.2, 1.2))
    return {
        "measured_at": when.astimezone(timezone.utc).isoformat(),
        "ch4_ppm": round(AMBIENT_PPM + rest * 1e6, 1),
        "ch4_pct": round(rest * 100, 3),
        "co2_pct": round(0.04 + rest * 3 + rnd.uniform(0, 0.01), 3),
        "h2s_ppm": round(h2s, 2),
        "voc_index": int(100 + min(300, q * 18) + rnd.uniform(-8, 8)),
        "leak_rate_gph": round(max(0.0, measured), 3),
        "battery_pct": int(max(5, min(100, battery))),
        "temperature_c": round(temp, 1),
        "pressure_hpa": round(p, 1),
    }


def devices() -> list[dict]:
    return json.loads((CONTENT / "devices.json").read_text())


def seed(days: int = 14) -> None:
    now = datetime.now(timezone.utc).replace(second=0, microsecond=0)
    start = now - timedelta(days=days)
    out = {}
    for d in devices():
        rnd = random.Random(d["seed"])
        rows = []
        steps = days * 48
        for i in range(steps):
            when = start + timedelta(minutes=30 * i)
            rows.append(reading(d, i / 2, when, rnd))
        out[d["serial"]] = rows
    (CONTENT / "readings.json").write_text(json.dumps(out))
    print(f"wrote {sum(len(v) for v in out.values())} readings for {len(out)} devices")


def live(api: str = os.environ.get("SIM_API", "http://127.0.0.1:8042/api/ingest"), every: float = float(os.environ.get("SIM_EVERY", "4"))) -> None:
    """Post one reading per device every few seconds, as if each were a real node."""
    ds = devices()
    rnds = {d["serial"]: random.Random(d["seed"] + 99) for d in ds}
    t0 = time.time()
    print(f"posting to {api} every {every}s; Ctrl+C to stop")
    while True:
        for d in ds:
            hours = 14 * 24 + (time.time() - t0) / 3600 * float(os.environ.get("SIM_SPEED", "60"))  # simulated hours per real hour
            body = reading(d, hours, datetime.now(timezone.utc), rnds[d["serial"]]) | {"serial": d["serial"]}
            try:
                r = requests.post(api, json=body, headers={"X-Device-Token": d["token"], "Accept": "application/json"}, timeout=5)
                print(d["serial"], r.status_code, body["leak_rate_gph"], "g/h", r.json().get("alerts", ""))
            except requests.RequestException as exc:
                print(d["serial"], "failed:", exc)
        time.sleep(every)


def spike(serial: str, api: str = os.environ.get("SIM_API", "http://127.0.0.1:8042/api/ingest")) -> None:
    """Post one reading with a sudden leak on one device, to show an alert live on stage."""
    d = next(x for x in devices() if x["serial"] == serial)
    body = reading(d, 14 * 24, datetime.now(timezone.utc), random.Random(), boost=6.0) | {"serial": serial}
    r = requests.post(api, json=body, headers={"X-Device-Token": d["token"], "Accept": "application/json"}, timeout=5)
    print(serial, r.status_code, body["leak_rate_gph"], "g/h", r.json())


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "seed"
    if mode == "seed":
        seed()
    elif mode == "spike":
        spike(sys.argv[2] if len(sys.argv) > 2 else "SIM-03")
    else:
        live()
