<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /** Local and demo data only. Never run in production. */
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
            AbsheronDemoSeeder::class,
            SentinelDemoSeeder::class,
        ]);
    }
}
