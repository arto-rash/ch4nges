<?php

namespace App\Http\Controllers\Api;

use App\Models\Alert;
use App\Models\Device;
use App\Models\Reading;
use App\Models\User;
use App\Support\AlertRules;
use App\Support\Present;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeviceController extends Controller
{
    public function index(): JsonResponse
    {
        $devices = Device::with('well.region')->orderBy('serial')->get();

        return response()->json(['data' => $devices->map(function (Device $d) {
            $last = $d->readings()->latest('measured_at')->first();
            $open = Alert::where('device_id', $d->id)->whereNull('acknowledged_at')->count();

            return Present::device($d) + [
                'well' => $d->well ? Present::wellSummary($d->well) + ['region_name' => $d->well->region?->name] : null,
                'last_reading' => $last ? $this->reading($last) : null,
                'open_alerts' => $open,
            ];
        })]);
    }

    public function show(Device $device): JsonResponse
    {
        $device->load('well.region');

        return response()->json(['data' => Present::device($device) + [
            'well' => $device->well ? Present::wellSummary($device->well) + ['region_name' => $device->well->region?->name] : null,
        ]]);
    }

    public function readings(Request $request, Device $device): JsonResponse
    {
        $hours = min(24 * 30, max(1, (int) $request->query('hours', 168)));
        $readings = $device->readings()->where('measured_at', '>=', now()->subHours($hours))->orderBy('measured_at')->get();
        $alerts = Alert::where('device_id', $device->id)->where('triggered_at', '>=', now()->subHours($hours))->orderBy('triggered_at')->get();

        return response()->json([
            'data' => $readings->map(fn (Reading $r) => $this->reading($r)),
            'alerts' => $alerts->map(fn (Alert $a) => Present::alert($a)),
        ]);
    }

    /**
     * Readings pushed by a Sentinel node. Authenticated by the device's own
     * token, not a user session; evaluated against the alert rules at once.
     */
    public function ingest(Request $request): JsonResponse
    {
        $data = $request->validate([
            'serial' => ['required', 'string'],
            'measured_at' => ['nullable', 'date'],
            'ch4_ppm' => ['nullable', 'numeric'], 'ch4_pct' => ['nullable', 'numeric'],
            'co2_pct' => ['nullable', 'numeric'], 'h2s_ppm' => ['nullable', 'numeric'],
            'voc_index' => ['nullable', 'integer'], 'leak_rate_gph' => ['nullable', 'numeric'],
            'battery_pct' => ['nullable', 'integer', 'between:0,100'],
            'temperature_c' => ['nullable', 'numeric'], 'pressure_hpa' => ['nullable', 'numeric'],
        ]);
        $device = Device::where('serial', $data['serial'])->firstOrFail();
        $token = (string) $request->header('X-Device-Token');
        abort_unless($device->token_hash && hash_equals($device->token_hash, hash('sha256', $token)), 401, 'bad_device_token');

        unset($data['serial']);
        $reading = $device->readings()->create($data + ['measured_at' => $data['measured_at'] ?? now()]);
        $device->update(['last_seen_at' => $reading->measured_at, 'battery_pct' => $reading->battery_pct ?? $device->battery_pct, 'status' => 'online']);
        if ($reading->leak_rate_gph !== null && $device->well && ! $device->is_demo) {
            $device->well->update(['latest_leak_gph' => $reading->leak_rate_gph]);
        }
        $alerts = AlertRules::evaluate($device->fresh('well'), $reading);

        return response()->json(['ok' => true, 'alerts' => count($alerts)], 201);
    }

    private function reading(Reading $r): array
    {
        return [
            't' => $r->measured_at?->toIso8601String(),
            'ch4_ppm' => $r->ch4_ppm, 'ch4_pct' => $r->ch4_pct, 'co2_pct' => $r->co2_pct,
            'h2s_ppm' => $r->h2s_ppm, 'voc_index' => $r->voc_index, 'leak_rate_gph' => $r->leak_rate_gph,
            'battery_pct' => $r->battery_pct, 'temperature_c' => $r->temperature_c, 'pressure_hpa' => $r->pressure_hpa,
        ];
    }
}
