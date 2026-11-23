<?php

namespace App\Console\Commands;

use App\Models\MapSheet;
use App\Models\Region;
use App\Models\Well;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Load the map pipeline's results (ml/out) into the database:
 * each sheet, every registry well inside the sheets, and every detected
 * symbol. A detection close to a registry well marks that well as "on the
 * 1954 map"; a detection with no registry well nearby becomes a candidate.
 */
#[Signature('ch4nges:import {path? : Pipeline output folder (default: ../ml/out)}')]
#[Description('Import historical-map detections and registry wells from the ML pipeline')]
class ImportPipeline extends Command
{
    public function handle(): int
    {
        $dir = rtrim($this->argument('path') ?: config('ch4nges.pipeline_out'), '/');
        foreach (['sheets.json', 'detections.json', 'registry.json', 'metrics.json'] as $file) {
            if (! is_file("$dir/$file")) {
                $this->error("Missing $dir/$file. Run the pipeline first: make pipeline");

                return self::FAILURE;
            }
        }
        $sheets = json_decode(file_get_contents("$dir/sheets.json"), true);
        $detections = json_decode(file_get_contents("$dir/detections.json"), true);
        $registry = json_decode(file_get_contents("$dir/registry.json"), true);
        $metrics = collect(json_decode(file_get_contents("$dir/metrics.json"), true)['sheets'] ?? [])->keyBy('sheet');
        $risk = is_file("$dir/risk.json") ? json_decode(file_get_contents("$dir/risk.json"), true) : [];

        $region = Region::where('slug', 'kern-county')->firstOrFail();

        DB::transaction(function () use ($region, $sheets, $detections, $registry, $metrics, $risk) {
            Well::where('region_id', $region->id)->whereIn('origin', ['map', 'registry'])->where('is_demo', false)->delete();
            $sheetIds = [];
            foreach ($sheets as $s) {
                $sheetIds[$s['id']] = MapSheet::updateOrCreate(['slug' => $s['id']], [
                    'region_id' => $region->id,
                    'name' => $s['name'],
                    'year' => $s['year'],
                    'scale' => $s['scale'],
                    'bounds' => $s['bounds'],
                    'image_path' => $s['image'],
                    'width' => $s['width'],
                    'height' => $s['height'],
                    'source_url' => $s['source'],
                    'licence' => $s['licence'],
                    'metrics' => $metrics[$s['id']] ?? null,
                ])->id;
            }

            // Best detection per registry well, so each registry well links to one map symbol.
            $byApi = [];
            foreach ($detections as $d) {
                if ($d['matched'] && ($d['nearest_registry']['api'] ?? null)) {
                    $api = $d['nearest_registry']['api'];
                    if (! isset($byApi[$api]) || $d['nearest_registry']['distance_m'] < $byApi[$api]['nearest_registry']['distance_m']) {
                        $byApi[$api] = $d;
                    }
                }
            }

            $now = now();
            $rows = [];
            foreach ($registry as $r) {
                $d = $byApi[$r['api']] ?? null;
                $rows[] = [
                    'code' => 'API-'.$r['api'],
                    'region_id' => $region->id,
                    'lat' => $r['lat'],
                    'lng' => $r['lon'],
                    'status' => 'registered',
                    'origin' => 'registry',
                    'registry_api' => $r['api'],
                    'registry_status' => $r['status'],
                    'registry_type' => $r['type'],
                    'operator' => $r['operator'],
                    'field_name' => self::field($r['field']),
                    'map_sheet_id' => $d ? $sheetIds[$d['sheet']] : null,
                    'map_row' => $d['row'] ?? null,
                    'map_col' => $d['col'] ?? null,
                    'detection_confidence' => $d['confidence'] ?? null,
                    'on_historical_map' => (bool) $d,
                    'nearest_registry_m' => $d['nearest_registry']['distance_m'] ?? null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
            foreach (array_chunk($rows, 500) as $chunk) {
                Well::insert($chunk);
            }

            $rows = [];
            $n = 0;
            $unmatched = array_values(array_filter($detections, fn ($d) => ! $d['matched']));
            usort($unmatched, fn ($a, $b) => $b['confidence'] <=> $a['confidence']);
            foreach ($unmatched as $d) {
                $n++;
                $factors = $risk[$d['id']] ?? null;
                $rows[] = [
                    'code' => sprintf('KC-%05d', $n),
                    'region_id' => $region->id,
                    'lat' => $d['lat'],
                    'lng' => $d['lon'],
                    'status' => 'candidate',
                    'origin' => 'map',
                    'operator' => null,
                    'field_name' => self::field($d['nearest_registry']['field'] ?? null),
                    'map_sheet_id' => $sheetIds[$d['sheet']],
                    'map_row' => $d['row'],
                    'map_col' => $d['col'],
                    'detection_confidence' => $d['confidence'],
                    'on_historical_map' => true,
                    'nearest_registry_m' => $d['nearest_registry']['distance_m'] ?? null,
                    'risk_score' => $factors['score'] ?? self::fallbackRisk($d),
                    'risk_factors' => json_encode($factors['factors'] ?? null),
                    'nearest_building_m' => $factors['building_m'] ?? null,
                    'nearest_water_m' => $factors['water_m'] ?? null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
            foreach (array_chunk($rows, 500) as $chunk) {
                Well::insert($chunk);
            }
        });

        $this->info(sprintf('Imported %d sheets, %d registry wells, %d candidates.', count($sheets), count($registry), Well::where('origin', 'map')->where('region_id', $region->id)->count()));

        return self::SUCCESS;
    }

    /** CalGEM uses "Any Field" for wells outside a named field. */
    private static function field(?string $name): ?string
    {
        return $name && $name !== 'Any Field' ? $name : null;
    }

    /** Without the risk file, rank by how sure the detector is and how far the nearest registry well is. */
    private static function fallbackRisk(array $d): int
    {
        $far = min(1.0, (($d['nearest_registry']['distance_m'] ?? 500) - 40) / 400);

        return (int) round(100 * (0.6 * $d['confidence'] + 0.4 * max(0, $far)));
    }
}
