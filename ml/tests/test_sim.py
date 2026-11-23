import random
from datetime import datetime, timezone

from sim.sentinel import DENSITY, CAP_L, reading


def test_deck_figure_two_grams_reach_half_percent_in_two_minutes():
    # 0.5 % of a 20 L cap is 0.1 L of methane = 0.0657 g; at 2 g/h that is about 2 minutes.
    minutes = (0.005 * CAP_L * DENSITY) / 2.0 * 60
    assert 1.9 < minutes < 2.1


def test_simulator_is_deterministic():
    d = {"serial": "X", "leak_gph": 1.5, "battery": 80, "seed": 7}
    when = datetime(2026, 11, 1, 12, tzinfo=timezone.utc)
    a = reading(d, 10.0, when, random.Random(1))
    b = reading(d, 10.0, when, random.Random(1))
    assert a == b


def test_post_plug_profile_stays_small():
    d = {"serial": "X", "leak_gph": 0.0, "battery": 80, "seed": 7, "profile": "post_plug"}
    rnd = random.Random(3)
    rates = [reading(d, h, datetime(2026, 11, 1, tzinfo=timezone.utc), rnd)["leak_rate_gph"] for h in range(0, 72)]
    assert max(rates) < 0.5
