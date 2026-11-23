<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /** Users, regions, the real pipeline data and the simulated Sentinel bench. Never run in production. */
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command->error('Seeders are for local and demo use only.');

            return;
        }

        $this->call([
            UserSeeder::class,
            RegionSeeder::class,
            KernCountySeeder::class,
            SentinelBenchSeeder::class,
        ]);
    }
}
