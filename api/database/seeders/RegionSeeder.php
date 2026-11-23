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
            'bounds' => [-119.76, 34.99, -118.86, 35.64],
            'summary' => 'USGS sheets from 1950 to 1954 over the Kern River, Kern Front, Midway-Sunset and Elk Hills oil fields, checked against the California state well registry (CalGEM).',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'los-angeles'], [
            'name' => 'Los Angeles',
            'country' => 'United States',
            'kind' => 'validation',
            'bounds' => [-118.5, 33.58, -117.75, 34.125],
            'summary' => 'USGS sheets from 1949 to 1953 over the Los Angeles Basin oil fields (Long Beach, Signal Hill, Wilmington, Torrance, Inglewood, Beverly Hills, Whittier, Brea-Olinda, Huntington Beach), checked against CalGEM.',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'absheron'], [
            'name' => 'Absheron',
            'country' => 'Azerbaijan',
            'kind' => 'pilot',
            'bounds' => [49.8, 40.3, 50.1, 40.55],
            'summary' => 'Balakhani, Sabunchu, Ramana, Surakhani and Bibiheybat: oil fields since the 1870s. No open well records exist yet; wells appear here as historical sheets are added.',
            'is_demo' => false,
        ]);
    }
}
