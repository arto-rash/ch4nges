<?php

namespace App\Support;

use App\Models\Alert;
use App\Models\Device;
use App\Models\Reading;

/**
 * Turns a new Sentinel reading into alerts. A rule does not fire again for the
 * same device while its last alert is open, or within the repeat window after
 * it was acknowledged.
 */
class AlertRules
{
    /** @return list<Alert> */
    public static function evaluate(Device $device, Reading $reading): array
    {
        $cfg = config('ch4nges.alerts');
        $well = $device->well;
        // A bench unit has no well; its scenario says what it stands in for.
        $plugged = in_array($well?->status, ['plugged', 'verified'], true) || $device->scenario === 'post_plug';
        $found = [];

        if (($reading->ch4_pct ?? 0) > $cfg['cap_ch4_pct']) {
            $found[] = ['cap_methane', 'critical', 'Methane in the cap above '.$cfg['cap_ch4_pct'].' %', $reading->ch4_pct, $cfg['cap_ch4_pct']];
        } elseif (($reading->leak_rate_gph ?? 0) > $cfg['cap_leak_gph']) {
            $found[] = ['cap_methane', 'critical', 'Leak rate above '.$cfg['cap_leak_gph'].' g/h', $reading->leak_rate_gph, $cfg['cap_leak_gph']];
        }

        if (($reading->h2s_ppm ?? 0) > $cfg['h2s_ppm']) {
            $found[] = ['h2s', 'critical', 'H₂S above '.$cfg['h2s_ppm'].' ppm: keep clear of the wellhead', $reading->h2s_ppm, $cfg['h2s_ppm']];
        }

        $previous = Reading::where('device_id', $device->id)
            ->where('id', '!=', $reading->id)
            ->where('measured_at', '>=', $reading->measured_at->copy()->subDay())
            ->where('measured_at', '<', $reading->measured_at)
            ->whereNotNull('leak_rate_gph')
            ->pluck('leak_rate_gph');
        if ($previous->count() >= 12 && $reading->leak_rate_gph !== null) {
            $mean = $previous->avg();
            if ($mean > 0.01 && $reading->leak_rate_gph > $cfg['spike_factor'] * $mean) {
                $found[] = ['spike', 'warning', 'Leak rate '.round($reading->leak_rate_gph / $mean, 1).'× the 24-hour average', $reading->leak_rate_gph, round($cfg['spike_factor'] * $mean, 3)];
            }
        }

        if ($plugged && ($reading->leak_rate_gph ?? 0) > $cfg['post_plug_gph']) {
            $found[] = ['post_plug', 'critical', 'Methane after plugging: the plug needs checking', $reading->leak_rate_gph, $cfg['post_plug_gph']];
        }

        if ($reading->battery_pct !== null && $reading->battery_pct < $cfg['battery_pct']) {
            $found[] = ['battery', 'info', 'Battery below '.$cfg['battery_pct'].' %: measuring every 60 minutes', $reading->battery_pct, $cfg['battery_pct']];
        }

        $created = [];
        foreach ($found as [$rule, $severity, $message, $value, $threshold]) {
            $recent = Alert::where('device_id', $device->id)->where('rule', $rule)
                ->where(fn ($q) => $q->whereNull('acknowledged_at')
                    ->orWhere('triggered_at', '>=', $reading->measured_at->copy()->subHours($cfg['repeat_hours'])))
                ->exists();
            if ($recent) {
                continue;
            }
            $created[] = Alert::create([
                'well_id' => $well?->id,
                'device_id' => $device->id,
                'rule' => $rule,
                'severity' => $severity,
                'message' => $message,
                'value' => $value,
                'threshold' => $threshold,
                'triggered_at' => $reading->measured_at,
                'is_demo' => $device->is_demo,
            ]);
        }

        return $created;
    }
}
