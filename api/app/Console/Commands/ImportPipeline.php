<?php

namespace App\Console\Commands;

use App\Models\MapSheet;
use App\Models\Region;
use App\Models\Well;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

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
        // The registry file holds every well across the sheets (about 87,000 rows).
        ini_set('memory_limit', '1024M');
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
        // Detections checked by eye and found not to be wells (lettering, building squares).
        $review = is_file("$dir/review.json") ? json_decode(file_get_contents("$dir/review.json"), true) : [];

        // Each sheet names its region (kern-county, los-angeles); the regions come from RegionSeeder.
        $regionIds = Region::pluck('id', 'slug');
        foreach (collect($sheets)->pluck('region')->filter()->unique() as $slug) {
            if (! isset($regionIds[$slug])) {
                $this->error("Unknown region $slug. Run: php artisan db:seed --class=RegionSeeder");

                return self::FAILURE;
            }
        }
        $regionOf = fn (?string $slug) => $regionIds[$slug ?? 'kern-county'];
        $touched = collect($sheets)->map(fn ($s) => $regionOf($s['region'] ?? null))->unique()->values();

        DB::transaction(function () use ($regionOf, $touched, $sheets, $detections, $registry, $metrics, $risk, $review) {
            Well::whereIn('region_id', $touched)->whereIn('origin', ['map', 'registry'])->where('is_demo', false)->delete();
            $sheetIds = [];
            $sheetRegion = [];
            foreach ($sheets as $s) {
                $sheetRegion[$s['id']] = $regionOf($s['region'] ?? null);
                $sheetIds[$s['id']] = MapSheet::updateOrCreate(['slug' => $s['id']], [
                    'region_id' => $sheetRegion[$s['id']],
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
                    'code' => 'api-'.$r['api'],
                    'name' => self::registryName($r),
                    'region_id' => $regionOf($r['region'] ?? null),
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

            // Candidates are named like wells in the field: oil field, then a number
            // ranked by risk (Fruitvale 1 is the field's most urgent candidate).
            $rows = [];
            $sheetNames = collect($sheets)->pluck('name', 'id');
            $unmatched = array_values(array_filter($detections, fn ($d) => ! $d['matched']));
            foreach ($unmatched as &$d) {
                $d['_risk'] = $risk[$d['id']]['score'] ?? self::fallbackRisk($d);
                $d['_field'] = self::field($d['nearest_registry']['field'] ?? null) ?? $sheetNames[$d['sheet']];
            }
            unset($d);
            // Reviewed false detections stay on record as dismissed, after the real candidates in numbering.
            usort($unmatched, fn ($a, $b) => [isset($review[$a['id']]), $a['_field'], -$a['_risk']] <=> [isset($review[$b['id']]), $b['_field'], -$b['_risk']]);
            $perField = [];
            foreach ($unmatched as $d) {
                $n = $perField[$d['_field']] = ($perField[$d['_field']] ?? 0) + 1;
                $factors = $risk[$d['id']] ?? null;
                $rows[] = [
                    'code' => Str::slug($d['_field']).'-'.$n,
                    'name' => $d['_field'].' '.$n,
                    'region_id' => $sheetRegion[$d['sheet']],
                    'lat' => $d['lat'],
                    'lng' => $d['lon'],
                    'status' => isset($review[$d['id']]) ? 'dismissed' : 'candidate',
                    'review_note' => $review[$d['id']]['reason'] ?? null,
                    'origin' => 'map',
                    'operator' => null,
                    'field_name' => $d['_field'],
                    'map_sheet_id' => $sheetIds[$d['sheet']],
                    'map_row' => $d['row'],
                    'map_col' => $d['col'],
                    'detection_confidence' => $d['confidence'],
                    'on_historical_map' => true,
                    'nearest_registry_m' => $d['nearest_registry']['distance_m'] ?? null,
                    'risk_score' => $d['_risk'],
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

        $this->info(sprintf('Imported %d sheets, %d registry wells, %d candidates.', count($sheets), count($registry), Well::where('origin', 'map')->where('status', 'candidate')->count()));

        return self::SUCCESS;
    }

    /** "Kern River Fee 12": lease and well number as the registry names it, else the API number. */
    private static function registryName(array $r): string
    {
        $lease = trim((string) ($r['lease'] ?? ''));
        $num = trim((string) ($r['well_number'] ?? ''));
        if ($lease === '' || strcasecmp($lease, 'unspecified') === 0) {
            return $num !== '' ? 'Well '.$num : 'API '.$r['api'];
        }

        // Registry leases are in capitals: keep short abbreviations (USL, NW, KCL), title-case the rest.
        $words = array_map(function (string $w): string {
            if (strlen($w) <= 3 && ctype_alpha($w) && ! in_array(strtolower($w), ['new', 'old', 'the', 'and', 'of', 'oil', 'gas', 'fee', 'red', 'big', 'bay', 'way'], true)) {
                return strtoupper($w);
            }
            $w = implode('-', array_map(fn ($p) => ucfirst(strtolower($p)), explode('-', $w)));

            return preg_replace_callback('/^Mc([a-z])/', fn ($m) => 'Mc'.strtoupper($m[1]), $w);
        }, preg_split('/\s+/', $lease));

        return implode(' ', $words).($num !== '' ? ' '.$num : '');
    }

    /** CalGEM uses "Any Field" for wells outside a named field. */
    /** CalGEM field names, readable: "Coyote, East" is East Coyote; "(ABD)" marks an abandoned field and is dropped. */
    private static function field(?string $name): ?string
    {
        if (! $name || $name === 'Any Field') {
            return null;
        }
        $name = trim(preg_replace('/\s*\((ABD|abd)\)\s*/', ' ', $name));
        if (preg_match('/^(.+),\s*(East|West|North|South|Northeast|Northwest|Southeast|Southwest)$/i', $name, $m)) {
            $name = ucfirst(strtolower($m[2])).' '.$m[1];
        }

        return $name;
    }

    /** Without the risk file, rank by how sure the detector is and how far the nearest registry well is. */
    private static function fallbackRisk(array $d): int
    {
        $far = min(1.0, (($d['nearest_registry']['distance_m'] ?? 500) - 40) / 400);

        return (int) round(100 * (0.6 * $d['confidence'] + 0.4 * max(0, $far)));
    }
}
