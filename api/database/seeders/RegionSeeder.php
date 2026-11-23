<?php

namespace Database\Seeders;

use App\Models\Region;
use Illuminate\Database\Seeder;

class RegionSeeder extends Seeder
{
    public function run(): void
    {
        Region::updateOrCreate(['slug' => 'kern-county'], [
            'name' => 'Kern County',
            'country' => 'United States',
            'kind' => 'validation',
            'bounds' => [-119.13, 35.37, -118.99, 35.63],
            'summary' => 'Real data. Three 1954 USGS sheets over the Kern River and Kern Front oil fields, checked against the California state well registry (CalGEM).',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'absheron'], [
            'name' => 'Absheron',
            'country' => 'Azerbaijan',
            'kind' => 'pilot',
            'bounds' => [49.78, 40.28, 50.06, 40.5],
            'summary' => 'Planned pilot. Wells, visits and Sentinel readings here are demo data that show the workflow, not measurements.',
            'is_demo' => true,
        ]);
    }
}
