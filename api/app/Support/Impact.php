<?php

namespace App\Support;

use App\Models\MapSheet;
use App\Models\PluggingEvent;
use App\Models\Region;
use App\Models\Well;

/**
 * Impact numbers in two kinds, always shown apart:
 * measured (from our own before-and-after readings) and modelled (the 3-year
 * plan's per-well estimate, central and low case).
 */
class Impact
{
    public static function summary(?int $regionId = null): array
    {
        $cfg = config('ch4nges.impact');
        $wells = Well::query()->when($regionId, fn ($q) => $q->where('region_id', $regionId));

        $byStatus = (clone $wells)->selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status');
        $byOrigin = (clone $wells)->selectRaw('origin, count(*) as n')->groupBy('origin')->pluck('n', 'origin');
        $sealed = (int) (($byStatus['plugged'] ?? 0) + ($byStatus['verified'] ?? 0));

        $events = PluggingEvent::query()
            ->when($regionId, fn ($q) => $q->whereHas('well', fn ($w) => $w->where('region_id', $regionId)))
            ->whereNotNull('leak_before_gph')->whereNotNull('leak_after_gph')->get();
        $measuredGph = $events->sum(fn ($e) => max(0, $e->leak_before_gph - $e->leak_after_gph));
        $measuredT = $measuredGph * 8760 / 1_000_000;

        $model = fn (string $case) => $sealed * $cfg['high_priority_t_ch4_per_year'][$case];

        return [
            'wells' => [
                'by_status' => $byStatus,
                'by_origin' => $byOrigin,
                'candidates' => (int) ($byStatus['candidate'] ?? 0),
                'confirmed_or_later' => (int) collect(['confirmed', 'monitored', 'plugged', 'verified'])->sum(fn ($s) => $byStatus[$s] ?? 0),
                'sealed' => $sealed,
            ],
            'sheets' => MapSheet::query()->when($regionId, fn ($q) => $q->where('region_id', $regionId))->count(),
            'measured' => [
                'plugged_with_readings' => $events->count(),
                'g_per_hour' => round($measuredGph, 2),
                't_ch4_per_year' => round($measuredT, 3),
                't_co2e_per_year' => round($measuredT * $cfg['gwp100'], 1),
            ],
            'modelled' => [
                'sealed_wells' => $sealed,
                'central' => ['t_ch4_per_year' => round($model('central'), 1), 't_co2e_per_year' => round($model('central') * $cfg['gwp100']), 'cars' => (int) round($model('central') * $cfg['gwp100'] / $cfg['car_t_co2_per_year'])],
                'low' => ['t_ch4_per_year' => round($model('low'), 1), 't_co2e_per_year' => round($model('low') * $cfg['gwp100']), 'cars' => (int) round($model('low') * $cfg['gwp100'] / $cfg['car_t_co2_per_year'])],
                'assumptions' => [
                    'Abandoned wells emit 3.5 Mt of methane a year (IEA Global Methane Tracker 2026); the low case uses 0.4 Mt from a bottom-up inventory.',
                    'The worst 10 % of wells cause 70 % of emissions. USGS says "most"; 70 % is our assumption.',
                    'Wells we prioritise for plugging are assumed to be high-priority wells.',
                    '1 t of methane = 29.8 t CO₂e over 100 years (IPCC AR6). One car = 4.6 t CO₂ a year (US EPA).',
                ],
            ],
            'regions' => Region::orderBy('id')->get()->map(fn (Region $r) => [
                'slug' => $r->slug,
                'name' => $r->name,
                'is_demo' => $r->is_demo,
                'wells' => $r->wells()->count(),
                'candidates' => $r->wells()->where('status', 'candidate')->count(),
                'sealed' => $r->wells()->whereIn('status', ['plugged', 'verified'])->count(),
            ]),
        ];
    }
}
