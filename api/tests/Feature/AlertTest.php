<?php

namespace Tests\Feature;

use App\Models\Alert;

class AlertTest extends Ch4ngesTestCase
{
    private function ingest(string $serial, array $reading, string $token = 'secret')
    {
        return $this->postJson('/api/ingest', ['serial' => $serial] + $reading, ['X-Device-Token' => $token]);
    }

    public function test_bad_device_token_is_rejected(): void
    {
        $device = $this->device($this->well(['status' => 'monitored']));

        $this->ingest($device->serial, ['leak_rate_gph' => 1], 'wrong')->assertUnauthorized();
    }

    public function test_each_rule_fires_once_while_open(): void
    {
        $device = $this->device($this->well(['status' => 'monitored']));

        $this->ingest($device->serial, ['leak_rate_gph' => 6.0, 'ch4_pct' => 0.6, 'h2s_ppm' => 12, 'battery_pct' => 15])->assertCreated();
        $this->ingest($device->serial, ['leak_rate_gph' => 6.5, 'ch4_pct' => 0.7, 'h2s_ppm' => 14, 'battery_pct' => 14])->assertCreated();

        $rules = Alert::pluck('rule')->sort()->values()->all();
        $this->assertSame(['battery', 'cap_methane', 'h2s'], $rules);
    }

    public function test_methane_after_plugging_fires(): void
    {
        $device = $this->device($this->well(['status' => 'plugged']));

        $this->ingest($device->serial, ['leak_rate_gph' => 0.3])->assertCreated()->assertJsonPath('alerts', 1);
        $this->assertSame('post_plug', Alert::first()->rule);
    }

    public function test_spike_against_the_24_hour_average(): void
    {
        $device = $this->device($this->well(['status' => 'monitored']));
        for ($i = 24; $i >= 1; $i--) {
            $this->ingest($device->serial, ['leak_rate_gph' => 1.0, 'measured_at' => now()->subMinutes(30 * $i)->toIso8601String()]);
        }
        $this->ingest($device->serial, ['leak_rate_gph' => 3.5])->assertCreated();

        $this->assertTrue(Alert::where('rule', 'spike')->exists());
    }

    public function test_bench_unit_without_a_well_still_raises_alerts(): void
    {
        $device = \App\Models\Device::create(['serial' => 'SIM-T', 'scenario' => 'post_plug', 'token_hash' => hash('sha256', 'secret'), 'is_demo' => true]);

        $this->ingest('SIM-T', ['leak_rate_gph' => 0.3])->assertCreated()->assertJsonPath('alerts', 1);
        $this->assertNull(Alert::first()->well_id);
    }

    public function test_acknowledge(): void
    {
        $device = $this->device($this->well(['status' => 'plugged']));
        $this->ingest($device->serial, ['leak_rate_gph' => 0.3]);
        $this->actingAsRole('field');

        $this->postJson('/api/alerts/'.Alert::first()->id.'/ack')->assertOk();
        $this->assertSame(0, $this->getJson('/api/alerts')->json('open'));
    }
}
