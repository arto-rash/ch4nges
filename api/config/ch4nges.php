<?php

/**
 * CH4NGES settings. Thresholds marked "working value" come from the team's
 * Sentinel design (deck slide 21) and will be agreed with partners in a pilot.
 */
return [
    // One-click demo logins. Off unless DEMO_LOGINS=true, and only for seeded *@ch4nges.demo accounts.
    'demo_logins' => env('DEMO_LOGINS', false),

    // The Python detector service. Only Laravel talks to it.
    'ml_url' => env('ML_URL', 'http://127.0.0.1:8043'),
    'ml_token' => env('ML_TOKEN', 'local-dev-token'),

    // Where the map pipeline writes its outputs (sheets, detections, registry, metrics).
    'pipeline_out' => env('PIPELINE_OUT', base_path('../ml/out')),

    'flux' => [
        // Methane density at about 25 °C, g/L.
        'methane_density_g_per_l' => 0.657,
        // A reading this close to ambient counts as no detection (instrument noise), ppm.
        'detection_limit_ppm' => 10,
        // "Detect, may be high" screening group (working value).
        'high_leak_gph' => 5.0,
        'high_cap_pct' => 0.5,
    ],

    'alerts' => [
        'cap_ch4_pct' => 0.5,
        'cap_leak_gph' => 5.0,
        'h2s_ppm' => 10.0,
        'spike_factor' => 3.0,
        'post_plug_gph' => 0.1,
        'battery_pct' => 20,
        // One alert per rule and device while it is open, and at most one a day after it is acknowledged.
        'repeat_hours' => 24,
    ],

    // Impact model from the 3-year plan (see docs/DATA.md for sources).
    'impact' => [
        'high_priority_t_ch4_per_year' => ['central' => 3.06, 'low' => 0.35],
        'gwp100' => 29.8,
        'car_t_co2_per_year' => 4.6,
    ],
];
