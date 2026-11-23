<?php

namespace Tests\Feature;

use App\Support\Impact;

class ExportTest extends Ch4ngesTestCase
{
    public function test_csv_export_has_inventory_columns_and_is_for_regulators(): void
    {
        $this->well(['status' => 'confirmed', 'latest_leak_gph' => 1.5]);

        $this->actingAsRole('viewer');
        $this->get('/api/export/inventory.csv')->assertForbidden();

        $this->actingAsRole('regulator');
        $csv = $this->get('/api/export/inventory.csv')->assertOk()->streamedContent();
        $header = str_getcsv(strtok($csv, "\n"));

        $this->assertSame(['well_code', 'well_name', 'latitude', 'longitude', 'region', 'status', 'origin', 'registry_api', 'registry_status', 'operator', 'field', 'on_historical_map', 'detection_confidence', 'risk_score', 'screening', 'latest_leak_g_per_h', 'demo_data'], $header);
        $this->assertStringContainsString('confirmed', $csv);
    }

    public function test_modelled_potential_uses_the_three_year_plan_numbers(): void
    {
        $this->well(['status' => 'candidate']);
        $this->well(['status' => 'candidate']);
        $this->well(['status' => 'plugged']);

        $m = Impact::summary()['modelled'];

        // 2 candidates × 3.06 t = 6.12 t CH4; × 29.8 = 182 t CO2e; / 4.6 = 40 cars.
        $this->assertEquals(6.1, $m['central']['t_ch4_per_year']);
        $this->assertEquals(182, $m['central']['t_co2e_per_year']);
        $this->assertSame(40, $m['central']['cars']);
        $this->assertEquals(0.7, $m['low']['t_ch4_per_year']);
    }
}
