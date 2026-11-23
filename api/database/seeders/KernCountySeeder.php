<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Artisan;

class KernCountySeeder extends Seeder
{
    /** Real data from the map pipeline, if it has been run (make pipeline). */
    public function run(): void
    {
        $dir = config('ch4nges.pipeline_out');
        if (! is_file($dir.'/detections.json')) {
            $this->command->warn('No pipeline output in '.$dir.'. Kern County stays empty; run: make pipeline');

            return;
        }
        Artisan::call('ch4nges:import', [], $this->command->getOutput());
    }
}
