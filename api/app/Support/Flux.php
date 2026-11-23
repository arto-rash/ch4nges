<?php

namespace App\Support;

/**
 * Leak rate from a static flux chamber: a sealed cap over the wellhead, methane
 * measured at the start and end of a timed window.
 *
 *     Q = V · ρ · (dC/dt + k · (C − Cₐ))
 *
 * V is the chamber volume in litres, ρ the density of methane, C the
 * concentration as a volume fraction and k the chamber's leakage constant per
 * hour. A well-sealed field cap has k close to zero, which is the default here.
 */
class Flux
{
    /** Leak rate in grams of methane per hour, or null when the inputs are incomplete. */
    public static function leakRate(?float $volumeL, ?float $minutes, ?float $startPpm, ?float $endPpm, float $k = 0.0, ?float $ambientPpm = null): ?float
    {
        if (! $volumeL || ! $minutes || $startPpm === null || $endPpm === null || $minutes <= 0) {
            return null;
        }
        $density = (float) config('ch4nges.flux.methane_density_g_per_l');
        $hours = $minutes / 60;
        $dcdt = (($endPpm - $startPpm) * 1e-6) / $hours;
        $leakage = $k * ((($endPpm + $startPpm) / 2 - ($ambientPpm ?? 2.0)) * 1e-6);

        return max(0.0, round($volumeL * $density * ($dcdt + $leakage), 3));
    }

    /**
     * Screening group used by US federal orphan-well guidelines: non_detect,
     * detect, or detect_high ("detect, may be high").
     */
    public static function screening(?float $leakGph, ?float $capPct, ?float $endPpm, ?float $ambientPpm): ?string
    {
        if ($leakGph === null && $capPct === null && $endPpm === null) {
            return null;
        }
        $flux = config('ch4nges.flux');
        if (($leakGph ?? 0) >= $flux['high_leak_gph'] || ($capPct ?? 0) >= $flux['high_cap_pct']) {
            return 'detect_high';
        }
        $above = ($endPpm ?? 0) - ($ambientPpm ?? 2.0);
        if (($leakGph ?? 0) <= 0.005 && $above < $flux['detection_limit_ppm'] && ($capPct ?? 0) <= 0) {
            return 'non_detect';
        }

        return 'detect';
    }
}
