<?php

namespace Database\Seeders;

use App\Models\Region;
use App\Models\User;
use App\Models\Well;
use App\Support\Flux;
use Illuminate\Database\Seeder;

/**
 * Demo data for the Absheron pilot: synthetic wells placed around historic
 * onshore oil fields, at every stage of the workflow. Every row is flagged
 * is_demo and the app labels it "Demo data".
 */
class AbsheronDemoSeeder extends Seeder
{
    private const FIELDS = [
        ['Balakhani', 40.462, 49.918, 0.010],
        ['Sabunchu', 40.444, 49.947, 0.008],
        ['Ramana', 40.434, 49.982, 0.007],
        ['Surakhani', 40.420, 50.004, 0.008],
        ['Bibiheybat', 40.318, 49.832, 0.005],
    ];

    /** Wells that carry a Sentinel in the demo (see database/content/devices.json). */
    private const MONITORED = ['AB-0003', 'AB-0011', 'AB-0019', 'AB-0035', 'AB-0043'];

    private const PLUGGED_WITH_SENTINEL = 'AB-0027';

    public function run(): void
    {
        mt_srand(7);
        $region = Region::where('slug', 'absheron')->firstOrFail();
        $field = User::where('email', 'field@ch4nges.demo')->first();
        Well::where('region_id', $region->id)->delete();

        $pool = array_merge(
            array_fill(0, 34, 'candidate'),
            array_fill(0, 18, 'confirmed'),
            array_fill(0, 9, 'plugged'),
            array_fill(0, 11, 'verified'),
            array_fill(0, 6, 'dismissed'),
        );
        shuffle($pool);

        for ($i = 1; $i <= 84; $i++) {
            $code = sprintf('AB-%04d', $i);
            [$name, $lat, $lng, $spread] = self::FIELDS[$i % count(self::FIELDS)];
            $status = match (true) {
                in_array($code, self::MONITORED, true) => 'monitored',
                $code === self::PLUGGED_WITH_SENTINEL => 'plugged',
                default => array_pop($pool) ?? 'candidate',
            };
            $building = round(40 + mt_rand(0, 900), 1);
            $water = round(80 + mt_rand(0, 2400), 1);
            [$score, $factors] = self::risk($building, $water, mt_rand(55, 99) / 100);
            $factors = array_values(array_filter($factors, fn ($f) => $f['key'] !== 'detection'));
            $score = min(100, array_sum(array_column($factors, 'points')) + 15);

            $well = Well::create([
                'code' => $code,
                'region_id' => $region->id,
                'lat' => round($lat + $this->jitter($spread), 6),
                'lng' => round($lng + $this->jitter($spread * 1.3), 6),
                'status' => $status,
                // No historical maps for Absheron yet (licence unclear), so demo wells are field reports.
                'origin' => 'field',
                'field_name' => $name,
                'risk_score' => $score,
                'risk_factors' => $factors,
                'nearest_building_m' => $building,
                'nearest_water_m' => $water,
                'detection_confidence' => null,
                'on_historical_map' => false,
                'is_demo' => true,
            ]);

            $this->visits($well, $field?->id);
        }
    }

    private function visits(Well $well, ?int $userId): void
    {
        if ($well->status === 'candidate') {
            return;
        }
        $days = mt_rand(20, 120);
        if ($well->status === 'dismissed') {
            $well->visits()->create([
                'user_id' => $userId, 'visited_at' => now()->subDays($days), 'casing_found' => false,
                'lat' => $well->lat, 'lng' => $well->lng, 'gps_accuracy_m' => mt_rand(3, 8),
                'notes' => 'No casing at the point or within 30 m. Symbol was a water tank on the old map.', 'is_demo' => true,
            ]);

            return;
        }

        $leak = match ($well->code) {
            'AB-0003' => 1.8, 'AB-0011' => 3.1, 'AB-0019' => 1.2, 'AB-0027' => 2.4, 'AB-0035' => 0.6, 'AB-0043' => 6.4,
            default => round(exp(mt_rand(-300, 250) / 100), 2),
        };
        $minutes = 10.0;
        $volume = 20.0;
        $rise = $leak * ($minutes / 60) / ($volume * config('ch4nges.flux.methane_density_g_per_l')) * 1e6;
        $start = 2.0 + mt_rand(0, 30) / 10;
        $end = round($start + $rise, 1);
        $computed = Flux::leakRate($volume, $minutes, $start, $end, 0.0, 2.0);
        $capPct = round($leak / (0.657 * 1500) * 100, 3);
        $screening = Flux::screening($computed, $capPct, $end, 2.0);

        $well->visits()->create([
            'user_id' => $userId, 'visited_at' => now()->subDays($days), 'casing_found' => true,
            'lat' => $well->lat, 'lng' => $well->lng, 'gps_accuracy_m' => mt_rand(3, 8),
            'ch4_pct' => $capPct, 'ch4_ppm' => round(2 + $capPct * 1e4, 1), 'co2_pct' => round(0.04 + $capPct * 3, 3),
            'h2s_ppm' => $well->code === 'AB-0011' ? 12.4 : round(mt_rand(0, 20) / 10, 1), 'voc_ppm' => round(mt_rand(1, 60) / 10, 1),
            'chamber_volume_l' => $volume, 'chamber_minutes' => $minutes, 'ambient_ppm' => 2.0, 'start_ppm' => $start, 'end_ppm' => $end,
            'leak_rate_gph' => $computed, 'screening' => $screening,
            'notes' => $this->note($well->status), 'is_demo' => true,
        ]);
        $well->update(['latest_leak_gph' => $computed, 'screening' => $screening]);

        if (in_array($well->status, ['plugged', 'verified'], true)) {
            $plugged = now()->subDays(max(3, $days - mt_rand(5, 15)));
            $after = $well->status === 'verified' ? round(mt_rand(0, 4) / 100, 3) : null;
            if ($well->code === self::PLUGGED_WITH_SENTINEL) {
                $plugged = now()->subDays(16);
            }
            $well->pluggings()->create([
                'plugged_at' => $plugged,
                'operator' => 'Contractor (demo)',
                'leak_before_gph' => $computed,
                'leak_after_gph' => $after,
                'verified_at' => $after !== null ? $plugged->copy()->addDays(30) : null,
                'notes' => $after !== null ? 'Cement plug. Verified with a 10-minute chamber test, below the detection limit.' : 'Cement plug. Verification visit pending.',
                'is_demo' => true,
            ]);
            if ($after !== null) {
                $well->update(['latest_leak_gph' => $after, 'screening' => 'non_detect']);
            }
        }
    }

    private function note(string $status): string
    {
        return match ($status) {
            'monitored' => 'Casing found, cut at ground level. Sentinel cap fitted.',
            'plugged', 'verified' => 'Casing found under 40 cm of soil. Ranked for plugging.',
            default => 'Casing found. Measured with the chamber; awaiting a decision.',
        };
    }

    /** Same scoring as the pipeline's risk step (ml/pipeline/risk.py), so demo and real wells compare. */
    public static function risk(float $buildingM, float $waterM, float $confidence, float $registryM = 500): array
    {
        $factors = [];
        $points = (int) round(25 * $confidence);
        $factors[] = ['key' => 'detection', 'label' => 'Detector confidence', 'value' => round($confidence * 100).' %', 'points' => $points];
        $undoc = $registryM >= 150 ? 25 : (int) round(25 * max(0, ($registryM - 40) / 110));
        $factors[] = ['key' => 'registry', 'label' => 'Nearest registered well', 'value' => $registryM >= 500 ? 'none within 500 m' : round($registryM).' m', 'points' => $undoc];
        $b = $buildingM < 100 ? 30 : ($buildingM < 250 ? 20 : ($buildingM < 500 ? 10 : 0));
        $factors[] = ['key' => 'building', 'label' => 'Nearest building', 'value' => round($buildingM).' m', 'points' => $b];
        $w = $waterM < 100 ? 20 : ($waterM < 300 ? 10 : 0);
        $factors[] = ['key' => 'water', 'label' => 'Nearest surface water', 'value' => round($waterM).' m', 'points' => $w];

        return [min(100, $points + $undoc + $b + $w), $factors];
    }

    private function jitter(float $spread): float
    {
        return (mt_rand(-1000, 1000) / 1000) * $spread;
    }
}
