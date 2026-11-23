<?php

namespace Database\Seeders;

use App\Models\Alert;
use App\Models\Device;
use App\Models\Reading;
use App\Support\AlertRules;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

/**
 * Six simulated Sentinel units on the bench, each running one scenario from
 * the team's design (ml/sim/sentinel.py). They are not attached to any well
 * and every row is flagged simulated: no well has been measured yet. Two weeks
 * of history go through the real alert rules; older alerts are acknowledged a
 * few hours after they fired, the way an operator would.
 */
class SentinelBenchSeeder extends Seeder
{
    public function run(): void
    {
        $devices = json_decode(file_get_contents(database_path('content/devices.json')), true);
        $readings = json_decode(file_get_contents(database_path('content/readings.json')), true);

        $last = collect($readings)->flatten(1)->max('measured_at');
        $shift = CarbonImmutable::parse($last)->diffInSeconds(now()->subMinutes(5));
        $keepOpenFrom = now()->subHours(36);

        foreach ($devices as $d) {
            $device = Device::updateOrCreate(['serial' => $d['serial']], [
                'well_id' => null,
                'scenario' => $d['profile'],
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
                AlertRules::evaluate($device, $reading);
                Alert::where('device_id', $device->id)->whereNull('acknowledged_at')
                    ->where('triggered_at', '<', $at->subHours(3))->where('triggered_at', '<', $keepOpenFrom)
                    ->get()->each(fn (Alert $a) => $a->update(['acknowledged_at' => $a->triggered_at->copy()->addHours(3)]));
            }

            $latest = Reading::where('device_id', $device->id)->latest('measured_at')->first();
            $device->update(['last_seen_at' => $latest?->measured_at, 'battery_pct' => $latest?->battery_pct]);
        }
    }
}
