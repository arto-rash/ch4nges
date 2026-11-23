"""The detector on synthetic symbols drawn the way 1950s USGS sheets print them."""

import cv2
import numpy as np

from pipeline.detect import find_candidates, is_blue, squareness, black_ink

PAPER = (246, 242, 230)
INK = (40, 38, 36)


def sheet(draw) -> np.ndarray:
    img = np.full((120, 120, 3), PAPER, np.uint8)
    draw(img)
    return cv2.GaussianBlur(img, (3, 3), 0.6)


def test_finds_an_open_circle():
    img = sheet(lambda im: cv2.circle(im, (60, 60), 5, INK, 1, cv2.LINE_AA))
    found = find_candidates(img)
    assert len(found) == 1
    assert abs(found[0].row - 60) <= 1 and abs(found[0].col - 60) <= 1


def test_ignores_a_filled_dot():
    img = sheet(lambda im: cv2.circle(im, (60, 60), 5, INK, -1, cv2.LINE_AA))
    assert find_candidates(img) == []


def test_ignores_a_building_square():
    img = sheet(lambda im: cv2.rectangle(im, (55, 55), (65, 65), INK, 1))
    assert find_candidates(img) == []


def test_square_scores_higher_than_circle():
    circle = sheet(lambda im: cv2.circle(im, (60, 60), 5, INK, 1, cv2.LINE_AA))
    square = sheet(lambda im: cv2.rectangle(im, (55, 55), (65, 65), INK, 1))
    assert squareness(black_ink(circle), 60, 60) < 0.045 < squareness(black_ink(square), 60, 60)


def test_blue_water_well_is_rejected():
    blue = sheet(lambda im: cv2.circle(im, (60, 60), 5, (40, 90, 170), 1, cv2.LINE_AA))
    black = sheet(lambda im: cv2.circle(im, (60, 60), 5, INK, 1, cv2.LINE_AA))
    assert is_blue(blue, 60, 60)
    assert not is_blue(black, 60, 60)
