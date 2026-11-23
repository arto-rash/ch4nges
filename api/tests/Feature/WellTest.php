<?php

namespace Tests\Feature;

class WellTest extends Ch4ngesTestCase
{
    public function test_guests_get_json_401(): void
    {
        $this->getJson('/api/wells')->assertUnauthorized();
    }

    public function test_wells_come_back_as_compact_rows_filtered_by_status(): void
    {
        $this->actingAsRole('viewer');
        $this->well(['status' => 'candidate']);
        $this->well(['status' => 'registered', 'origin' => 'registry']);

        $res = $this->getJson('/api/wells?status[]=candidate')->assertOk();

        $this->assertCount(1, $res->json('rows'));
        $this->assertSame(['code', 'name', 'lng', 'lat', 'status', 'origin', 'risk', 'on_map', 'demo'], $res->json('fields'));
    }

    public function test_bbox_filter(): void
    {
        $this->actingAsRole('viewer');
        $this->well(['lat' => 0.5, 'lng' => 0.5]);
        $this->well(['lat' => 5, 'lng' => 5]);

        $this->assertCount(1, $this->getJson('/api/wells?bbox=0,0,1,1')->json('rows'));
    }

    public function test_viewer_cannot_change_status(): void
    {
        $this->actingAsRole('viewer');
        $well = $this->well();

        $this->postJson("/api/wells/{$well->code}/status", ['status' => 'confirmed'])->assertForbidden();
    }

    public function test_regulator_moves_a_candidate_along_allowed_paths_only(): void
    {
        $this->actingAsRole('regulator');
        $well = $this->well();

        $this->postJson("/api/wells/{$well->code}/status", ['status' => 'verified'])->assertStatus(422);
        $this->postJson("/api/wells/{$well->code}/status", ['status' => 'confirmed'])->assertOk()->assertJsonPath('data.status', 'confirmed');
    }

    public function test_plugging_records_the_leak_before(): void
    {
        $this->actingAsRole('regulator');
        $well = $this->well(['status' => 'confirmed', 'latest_leak_gph' => 3.2]);

        $this->postJson("/api/wells/{$well->code}/status", ['status' => 'plugged'])->assertOk();

        $this->assertEquals(3.2, $well->pluggings()->first()->leak_before_gph);
    }
}
