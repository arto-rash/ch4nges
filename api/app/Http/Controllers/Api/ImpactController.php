<?php

namespace App\Http\Controllers\Api;

use App\Models\MapSheet;
use App\Models\Region;
use App\Models\Well;
use App\Support\Impact;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ImpactController extends Controller
{
    /** Headline numbers for the sign-in screen. Public: counts only, no locations. */
    public function headline(): JsonResponse
    {
        $sheets = MapSheet::all();
        $random = $sheets->map(fn (MapSheet $s) => $s->metrics['random_point_match_rate'] ?? null)->filter()->values();

        return response()->json([
            'sheets' => $sheets->count(),
            'symbols' => $sheets->sum(fn (MapSheet $s) => $s->metrics['detections'] ?? 0),
            'matched' => $sheets->sum(fn (MapSheet $s) => $s->metrics['matched_to_registry'] ?? 0),
            'registry_wells' => Well::where('origin', 'registry')->count(),
            'candidates' => Well::where('origin', 'map')->where('is_demo', false)->where('status', 'candidate')->count(),
            // detections a person checked and ruled out (lettering, building squares)
            'dismissed' => Well::where('origin', 'map')->where('is_demo', false)->where('status', 'dismissed')->count(),
            'year_min' => $sheets->min('year'),
            'year_max' => $sheets->max('year'),
            // regions with scanned sheets, most sheets first
            'regions' => $sheets->load('region')->groupBy(fn (MapSheet $s) => $s->region?->name)->sortByDesc(fn ($g) => $g->count())->keys()->filter()->values(),
            'random_min' => $random->min(),
            'random_max' => $random->max(),
        ]);
    }

    public function summary(Request $request): JsonResponse
    {
        $region = $request->query('region') ? Region::where('slug', $request->query('region'))->first() : null;

        return response()->json(['data' => Impact::summary($region?->id) + [
            'detector' => MapSheet::orderBy('id')->get()->map(fn (MapSheet $s) => ['slug' => $s->slug, 'name' => $s->name, 'year' => $s->year, 'metrics' => $s->metrics]),
        ]]);
    }

    /**
     * Inventory export. Columns follow what an inactive-well inventory needs:
     * an identifier, location, status, how the well was found and the latest
     * measured emission, with the evidence used.
     */
    public function csv(Request $request): StreamedResponse
    {
        $this->requireRole($request, ['regulator', 'admin']);
        $query = $this->exportQuery($request);

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['well_code', 'well_name', 'latitude', 'longitude', 'region', 'status', 'origin', 'registry_api', 'registry_status', 'operator', 'field', 'on_historical_map', 'detection_confidence', 'risk_score', 'screening', 'latest_leak_g_per_h', 'demo_data']);
            $query->with('region')->orderBy('id')->chunk(1000, function ($wells) use ($out) {
                foreach ($wells as $w) {
                    fputcsv($out, [$w->code, $w->name, $w->lat, $w->lng, $w->region?->name, $w->status, $w->origin, $w->registry_api, $w->registry_status, $w->operator, $w->field_name, $w->on_historical_map ? 'yes' : 'no', $w->detection_confidence, $w->risk_score, $w->screening, $w->latest_leak_gph, $w->is_demo ? 'yes' : 'no']);
                }
            });
            fclose($out);
        }, 'ch4nges-inventory-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv']);
    }

    public function geojson(Request $request): JsonResponse
    {
        $this->requireRole($request, ['regulator', 'admin']);
        $features = $this->exportQuery($request)->with('region')->orderBy('id')->get()->map(fn (Well $w) => [
            'type' => 'Feature',
            'geometry' => ['type' => 'Point', 'coordinates' => [$w->lng, $w->lat]],
            'properties' => ['code' => $w->code, 'name' => $w->name, 'region' => $w->region?->name, 'status' => $w->status, 'origin' => $w->origin, 'registry_api' => $w->registry_api, 'risk_score' => $w->risk_score, 'screening' => $w->screening, 'latest_leak_gph' => $w->latest_leak_gph, 'demo_data' => $w->is_demo],
        ]);

        return response()->json(['type' => 'FeatureCollection', 'features' => $features], 200, ['Content-Disposition' => 'attachment; filename="ch4nges-inventory.geojson"']);
    }

    private function exportQuery(Request $request)
    {
        $statuses = array_filter(explode(',', (string) $request->query('status', 'candidate,confirmed,monitored,plugged,verified')));

        return Well::query()->whereIn('status', $statuses)
            ->when($request->query('region'), fn ($q, $slug) => $q->whereHas('region', fn ($r) => $r->where('slug', $slug)));
    }
}
