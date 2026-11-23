<?php

namespace Tests\Feature;

class VisitTest extends Ch4ngesTestCase
{
    public function test_field_visit_computes_leak_on_the_server_and_confirms_the_well(): void
    {
        $this->actingAsRole('field');
        $well = $this->well();

        $res = $this->postJson("/api/wells/{$well->code}/visits", [
            'casing_found' => true,
            'chamber_volume_l' => 20, 'chamber_minutes' => 10, 'start_ppm' => 2.5, 'end_ppm' => 3200, 'ambient_ppm' => 2,
            'leak_rate_gph' => 999, // ignored: never trusted from the client
        ])->assertCreated();

        $this->assertEqualsWithDelta(0.252, $res->json('data.leak_rate_gph'), 0.001);
        $this->assertSame('detect', $res->json('data.screening'));
        $this->assertSame('confirmed', $well->fresh()->status);
    }

    public function test_viewer_cannot_record_visits(): void
    {
        $this->actingAsRole('viewer');
        $well = $this->well();

        $this->postJson("/api/wells/{$well->code}/visits", ['casing_found' => true])->assertForbidden();
    }
}
