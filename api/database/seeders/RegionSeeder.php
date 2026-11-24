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
            'bounds' => [-119.88, 34.99, -118.86, 35.64],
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
        Region::updateOrCreate(['slug' => 'ventura'], [
            'name' => 'Ventura',
            'country' => 'United States',
            'kind' => 'validation',
            'bounds' => [-119.5, 34.24, -119.24, 34.39],
            'summary' => 'USGS sheets from 1950 and 1951 over the Ventura Avenue and Rincon oil fields, checked against CalGEM.',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'coalinga'], [
            'name' => 'Coalinga',
            'country' => 'United States',
            'kind' => 'validation',
            'bounds' => [-120.38, 36.12, -120.12, 36.26],
            'summary' => 'USGS sheets from 1956 over the Coalinga oil field, checked against CalGEM.',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'oklahoma'], [
            'name' => 'Oklahoma',
            'country' => 'United States',
            'kind' => 'validation',
            'bounds' => [-97.500, 34.125, -96.000, 36.000],
            'summary' => 'USGS sheets from 1958 to 1972 (Seminole, Sapulpa South, Healdton), checked against the state well registry in OGIM within 100 m.',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'texas'], [
            'name' => 'Texas',
            'country' => 'United States',
            'kind' => 'validation',
            'bounds' => [-98.625, 30.000, -94.000, 34.125],
            'summary' => 'USGS sheets from 1943 to 1972 (Beaumont East, Kilgore NE, Burkburnett, Corsicana), checked against the state well registry in OGIM within 100 m.',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'kansas'], [
            'name' => 'Kansas',
            'country' => 'United States',
            'kind' => 'validation',
            'bounds' => [-97.000, 37.625, -96.875, 37.875],
            'summary' => 'USGS sheets from 1961 (El Dorado SW, Augusta), checked against the state well registry in OGIM within 100 m.',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'ohio'], [
            'name' => 'Ohio',
            'country' => 'United States',
            'kind' => 'validation',
            'bounds' => [-83.750, 41.000, -83.625, 41.125],
            'summary' => 'USGS sheets from 1960 (Findlay), checked against the state well registry in OGIM within 100 m.',
            'is_demo' => false,
        ]);
        Region::updateOrCreate(['slug' => 'absheron'], [
            'name' => 'Absheron',
            'country' => 'Azerbaijan',
            'kind' => 'pilot',
            'bounds' => [49.35, 39.85, 51.0, 40.65],
            'summary' => 'Oil fields since the 1870s: Balakhani, Sabunchu, Ramana, Surakhani, Bibiheybat, Lokbatan, Qaradag, Pirallahi and Neft Dashlari offshore. No open well registry; the map shows OGIM field outlines and platforms, and wells mapped in OpenStreetMap.',
            'is_demo' => false,
        ]);
    }
}
