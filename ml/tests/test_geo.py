from rasterio.warp import transform_bounds


def test_nad27_neatline_moves_about_80_metres_in_kern_county():
    # The sheets are NAD27; the app's map is WGS84. The shift here is ~84 m, mostly east-west.
    w, s, e, n = transform_bounds("EPSG:4267", "EPSG:4326", -119.125, 35.375, -119.0, 35.5)
    shift_m = abs(w - -119.125) * 111_320 * 0.815
    assert 60 < shift_m < 110
