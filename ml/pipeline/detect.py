"""Find oil and gas well symbols on scanned USGS topographic maps.

On 1950s USGS 1:24,000 sheets an oil or gas well is printed as a small open
circle in black ink, about 9 pixels across at the 2 m per pixel scan
resolution. Contour lines are brown, water is blue, and roads and lettering are
black, so the detector works in three steps:

1. Keep only neutral dark ink (black layer), dropping brown, red and blue.
2. Match a ring template against that ink layer and keep local peaks.
3. Check each peak's geometry: the ring must be mostly inked, its centre must
   be empty, and the band just outside it must be mostly clear. That last check
   removes the loops inside digits and letters such as "0", "6", "8" and "o",
   which always have other ink right next to them.
4. Reject outlines with corners (buildings are small open squares of the same
   size) and blue rings (water wells and springs).
5. Reject rings that sit inside a line of lettering (see context_ok).

A gradient-boosted classifier (trained in pipeline.train) then turns the patch
around each surviving peak into a confidence score.
"""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

RADIUS = 5.0          # ring radius in pixels at 2 m per pixel (symbols run 4.3 to 5.6)
PATCH = 25            # side of the square patch used for features (odd)
SQUARE_MAX = 0.045
BLUE_MIN = 5.0        # blue minus red on the ring: water wells and springs are printed in blue    # above this the outline has corners: a building, not a well


@dataclass
class Candidate:
    row: int
    col: int
    ring: float       # share of ring samples that are inked
    hollow: float     # share of centre samples that are clear
    clear: float      # share of the outer band that is clear
    score: float      # template correlation


def black_ink(rgb: np.ndarray) -> np.ndarray:
    """Return a float mask (0..1) of neutral dark ink."""
    rgb = rgb.astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    brightest = np.maximum(np.maximum(r, g), b)
    spread = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
    # Soft darkness: 0 at paper white, 1 at full black. Printed black ink in
    # these scans is often only mid grey at the edge of a thin line.
    dark = np.clip((215.0 - brightest) / 120.0, 0.0, 1.0)
    # Brown contours and blue water are strongly coloured; black ink is not.
    neutral = np.clip((70.0 - spread) / 35.0, 0.0, 1.0)
    return (dark * neutral).astype(np.float32)


def ring_template(radius: float = RADIUS, size: int = 15) -> np.ndarray:
    yy, xx = np.mgrid[0:size, 0:size] - (size - 1) / 2
    d = np.sqrt(xx**2 + yy**2)
    ring = np.exp(-((d - radius) ** 2) / (2 * 0.8**2))
    # Penalise ink in the centre so filled dots score low.
    ring -= 0.6 * (d < radius - 2.2)
    return (ring - ring.mean()).astype(np.float32)


def _samples(radius: float, n: int) -> tuple[np.ndarray, np.ndarray]:
    angles = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return np.sin(angles) * radius, np.cos(angles) * radius


def _share(mask: np.ndarray, row: int, col: int, radius: float, n: int) -> float:
    dy, dx = _samples(radius, n)
    rr = np.clip(np.round(row + dy).astype(int), 0, mask.shape[0] - 1)
    cc = np.clip(np.round(col + dx).astype(int), 0, mask.shape[1] - 1)
    return float(mask[rr, cc].mean())


def find_candidates(rgb: np.ndarray, min_score: float = 0.22, rejected: list | None = None) -> list[Candidate]:
    ink = black_ink(rgb)
    smooth = cv2.GaussianBlur(ink, (3, 3), 0)
    template = ring_template()
    response = cv2.matchTemplate(smooth, template, cv2.TM_CCOEFF_NORMED)
    pad = template.shape[0] // 2
    # Local maxima within a 7 px neighbourhood.
    dilated = cv2.dilate(response, np.ones((7, 7), np.uint8))
    peaks = np.argwhere((response >= dilated) & (response > min_score))
    out: list[Candidate] = []
    for r, c in peaks:
        row, col = int(r + pad), int(c + pad)
        if row < 12 or col < 12 or row > ink.shape[0] - 13 or col > ink.shape[1] - 13:
            continue
        ring = max(_share(ink, row, col, rad, 28) for rad in (4.3, 4.8, 5.3, 5.8))
        hollow = 1.0 - float(ink[row - 1 : row + 2, col - 1 : col + 2].mean())
        clear = 1.0 - _share(ink, row, col, 8.6, 40)
        if ring < 0.42 or hollow < 0.72 or clear < 0.62:
            continue
        if is_blue(rgb, row, col) or squareness(ink, row, col) > SQUARE_MAX or not context_ok(ink, row, col):
            if rejected is not None:
                rejected.append(Candidate(row, col, ring, hollow, clear, float(response[r, c])))
            continue
        out.append(Candidate(row, col, ring, hollow, clear, float(response[r, c])))
    return out


def is_blue(rgb: np.ndarray, row: int, col: int) -> bool:
    """Blue open circles are water wells and springs, not oil or gas wells.

    Takes the darkest third of the ring at each plausible radius and compares
    blue with red. Black ink in these scans runs a little warm (blue minus red
    below -5); blue ink is clearly positive (+15 and up).
    """
    img = rgb.astype(np.float32)
    best = -255.0
    for radius in (4.3, 4.8, 5.3, 5.8):
        dy, dx = _samples(radius, 32)
        rr = np.clip(np.round(row + dy).astype(int), 0, rgb.shape[0] - 1)
        cc = np.clip(np.round(col + dx).astype(int), 0, rgb.shape[1] - 1)
        px = img[rr, cc]
        darkest = px[np.argsort(px.sum(axis=1))[:10]]
        best = max(best, float((darkest[:, 2] - darkest[:, 0]).mean()))
    return best > BLUE_MIN


def squareness(ink: np.ndarray, row: int, col: int) -> float:
    """How much the outline has four corners (0 = round, higher = square).

    Buildings are printed as small open squares the same size as a well
    circle. Along 48 rays from the centre, find the radius where the ink
    peaks; a circle gives a flat profile, a square or diamond gives a profile
    that rises at its four corners, a strong cos(4θ) component, whatever its
    rotation.
    """
    angles = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    radii = np.arange(3.0, 7.75, 0.25)
    ys = row + np.outer(np.sin(angles), radii)
    xs = col + np.outer(np.cos(angles), radii)
    vals = cv2.remap(ink, xs.astype(np.float32), ys.astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
    # Prefer the peak nearest the symbol's radius, so a road or contour passing
    # just outside the ring does not pull a ray out to it.
    prior = np.exp(-((radii - RADIUS) ** 2) / (2 * 1.5**2))
    peak = radii[np.argmax(vals * prior, axis=1)]
    strong = vals.max(axis=1) > 0.2
    if strong.sum() < 24:
        return 1.0
    r = peak[strong]
    a = angles[strong]
    keep = np.abs(r - np.median(r)) <= 1.6
    r, a = r[keep], a[keep]
    if len(r) < 20:
        return 1.0
    a4 = np.abs(np.sum((r - r.mean()) * np.exp(-4j * a))) * 2 / len(r)
    return float(a4 / max(r.mean(), 1e-6))


def _ring_like(w: int, h: int) -> bool:
    return 7 <= w <= 15 and 7 <= h <= 15 and abs(w - h) <= 3


def context_ok(ink: np.ndarray, row: int, col: int) -> bool:
    """Reject rings that are really parts of lettering or larger drawings.

    Two tests on the connected pieces of ink around the candidate:
    the ring itself must be a small closed shape, not the bowl of a large
    letter or a loop in a road; and it must not sit in a line of other,
    non-ring pieces, which is what a word looks like. Clusters of well
    symbols survive, because their neighbours are rings too.
    """
    half = 30
    r0, c0 = max(0, row - half), max(0, col - half)
    # A low threshold keeps faint rings in one piece; printed rings often break
    # into arcs at a stricter one.
    patch = (ink[r0 : row + half + 1, c0 : col + half + 1] > 0.28).astype(np.uint8)
    if patch.size == 0:
        return False
    n, labels, stats, cents = cv2.connectedComponentsWithStats(patch, connectivity=8)
    cr, cc = row - r0, col - c0
    hit: set[int] = set()
    for radius in (4.5, 5.0, 5.5):
        dy, dx = _samples(radius, 32)
        ids = labels[np.clip(np.round(cr + dy).astype(int), 0, patch.shape[0] - 1), np.clip(np.round(cc + dx).astype(int), 0, patch.shape[1] - 1)]
        hit.update(int(i) for i in ids[ids > 0])
    if not hit:
        return False
    # The ring may be several arcs; take them together.
    x0 = min(stats[i][0] for i in hit)
    y0 = min(stats[i][1] for i in hit)
    x1 = max(stats[i][0] + stats[i][2] for i in hit)
    y1 = max(stats[i][1] + stats[i][3] for i in hit)
    area = sum(stats[i][4] for i in hit)
    if not _ring_like(int(x1 - x0), int(y1 - y0)) or area > 170:
        return False
    in_line = 0
    for k in range(1, n):
        if k in hit:
            continue
        kx, ky, kw, kh, karea = stats[k]
        if karea < 12:
            continue
        long_side, short_side = max(kw, kh), max(1, min(kw, kh))
        if long_side > 26 or long_side / short_side > 3.2:
            continue              # road lines, dashes and borders: not lettering
        ky_c, kx_c = cents[k][1], cents[k][0]
        dist = np.hypot(ky_c - cr, kx_c - cc)
        if karea > 160 and dist < 16:
            return False          # a large letter or number right next to it
        if dist < 28 and abs(ky_c - cr) < 7 and not _ring_like(int(kw), int(kh)):
            in_line += 1
    return in_line < 2


def patch_features(rgb: np.ndarray, row: int, col: int) -> np.ndarray:
    """Features for the classifier: a small ink patch plus ring statistics."""
    from skimage.feature import hog

    half = PATCH // 2
    ink = black_ink(rgb[row - half - 1 : row + half + 2, col - half - 1 : col + half + 2])
    ink = ink[1:-1, 1:-1]
    if ink.shape != (PATCH, PATCH):
        ink = cv2.resize(ink, (PATCH, PATCH))
    h = hog(ink, orientations=8, pixels_per_cell=(6, 6), cells_per_block=(2, 2), feature_vector=True)
    radial = []
    yy, xx = np.mgrid[0:PATCH, 0:PATCH] - half
    d = np.sqrt(xx**2 + yy**2)
    for lo in range(0, 12, 1):
        sel = (d >= lo) & (d < lo + 1)
        radial.append(float(ink[sel].mean()) if sel.any() else 0.0)
    return np.concatenate([h, np.array(radial, dtype=np.float32), [ink.mean()]]).astype(np.float32)
