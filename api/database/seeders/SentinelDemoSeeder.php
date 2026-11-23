<?php

namespace Database\Seeders;

use App\Models\Alert;
use App\Models\Device;
use App\Models\Reading;
use App\Models\Well;
use App\Support\AlertRules;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

/**
 * Six demo Sentinel nodes with two weeks of readings from the simulator
 * (ml/sim/sentinel.py seed). Timestamps are shifted so the newest reading is
 * from just now, and every reading goes through the real alert rules.
 * Alerts older than a day and a half are acknowledged a few hours after they
 * fired, the way an operator would.
 */
class SentinelDemoSeeder extends Seeder
{
    public function run(): void
    {
        $devices = json_decode(file_get_contents(database_path('content/devices.json')), true);
        $readings = json_decode(file_get_contents(database_path('content/readings.json')), true);

        $last = collect($readings)->flatten(1)->max('measured_at');
        $shift = CarbonImmutable::parse($last)->diffInSeconds(now()->subMinutes(5));
        $keepOpenFrom = now()->subHours(36);

        foreach ($devices as $d) {
            $well = Well::where('code', $d['well'])->first();
            if (! $well) {
                continue;
            }
            $device = Device::updateOrCreate(['serial' => $d['serial']], [
                'well_id' => $well->id,
                'status' => 'online',
                'link' => $d['link'],
                'firmware' => $d['firmware'],
                'installed_at' => now()->subDays(15),
                'token_hash' => hash('sha256', $d['token']),
                'is_demo' => true,
            ]);
            $device->readings()->delete();
            Alert::where('device_id', $device->id)->delete();

            foreach ($readings[$d['serial']] ?? [] as $row) {
                $at = CarbonImmutable::parse($row['measured_at'])->addSeconds($shift);
                $reading = $device->readings()->create(['measured_at' => $at] + array_diff_key($row, ['measured_at' => 1]));
                AlertRules::evaluate($device->setRelation('well', $well), $reading);
                Alert::where('device_id', $device->id)->whereNull('acknowledged_at')
                    ->where('triggered_at', '<', $at->subHours(3))->where('triggered_at', '<', $keepOpenFrom)
                    ->get()->each(fn (Alert $a) => $a->update(['acknowledged_at' => $a->triggered_at->copy()->addHours(3)]));
            }

            $latest = Reading::where('device_id', $device->id)->latest('measured_at')->first();
            $device->update(['last_seen_at' => $latest?->measured_at, 'battery_pct' => $latest?->battery_pct]);
            if ($well->status === 'monitored' && $latest) {
                $well->update(['latest_leak_gph' => $latest->leak_rate_gph]);
            }
        }
    }
}
