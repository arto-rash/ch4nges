<?php

namespace Tests\Feature;

use App\Models\MapSheet;

class HomeTest extends Ch4ngesTestCase
{
    public function test_headline_counts_candidates_dismissed_and_the_random_baseline(): void
    {
        foreach ([0.08, 0.21] as $i => $rate) {
            MapSheet::create(['slug' => "s$i", 'region_id' => $this->region->id, 'name' => "S$i", 'year' => 1950, 'scale' => 24000, 'bounds' => [0, 0, 1, 1], 'image_path' => 'x.jpg', 'width' => 1, 'height' => 1, 'source_url' => 'https://example.test', 'licence' => 'public domain', 'metrics' => ['detections' => 100, 'matched_to_registry' => 90, 'random_point_match_rate' => $rate]]);
        }
        $this->well(['status' => 'candidate']);
        $this->well(['status' => 'candidate']);
        $this->well(['status' => 'dismissed']);

        $this->getJson('/api/headline')
            ->assertOk()
            ->assertJson(['sheets' => 2, 'symbols' => 200, 'matched' => 180, 'candidates' => 2, 'dismissed' => 1, 'random_min' => 0.08, 'random_max' => 0.21]);
    }

    public function test_urgent_lists_the_riskiest_candidates_first(): void
    {
        $this->actingAsRole('viewer');
        $this->well(['risk_score' => 40]);
        $top = $this->well(['risk_score' => 84]);
        $this->well(['risk_score' => 99, 'status' => 'dismissed']);

        $res = $this->getJson('/api/wells/urgent?limit=2')->assertOk();
        $this->assertSame($top->code, $res->json('data.0.code'));
        $this->assertCount(2, $res->json('data'));
    }
}
