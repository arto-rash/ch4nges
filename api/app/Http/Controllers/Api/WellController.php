<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use App\Models\Well;
use App\Support\Present;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class WellController extends Controller
{
    /**
     * Wells for the map. The map clusters on the client, so this returns every
     * matching well with only the fields the map needs to colour and label a point.
     */
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'bbox' => ['nullable', 'string'],
            'region' => ['nullable', 'string'],
            'status' => ['nullable', 'array'],
            'status.*' => [Rule::in(Well::STATUSES)],
            'origin' => ['nullable', 'array'],
            'origin.*' => [Rule::in(['map', 'registry', 'field'])],
            'min_risk' => ['nullable', 'integer', 'min:0', 'max:100'],
        ]);

        $query = Well::query()->select(['code', 'name', 'lat', 'lng', 'status', 'origin', 'risk_score', 'on_historical_map', 'is_demo']);
        if (! empty($data['bbox'])) {
            [$w, $s, $e, $n] = array_map('floatval', explode(',', $data['bbox']) + [0, 0, 0, 0]);
            $query->whereBetween('lng', [$w, $e])->whereBetween('lat', [$s, $n]);
        }
        if (! empty($data['region'])) {
            $query->whereHas('region', fn ($q) => $q->where('slug', $data['region']));
        }
        if (! empty($data['status'])) {
            $query->whereIn('status', $data['status']);
        }
        if (! empty($data['origin'])) {
            $query->whereIn('origin', $data['origin']);
        }
        if (isset($data['min_risk'])) {
            $query->where('risk_score', '>=', $data['min_risk']);
        }

        // Compact rows instead of GeoJSON: the registry layer alone is 31k points,
        // and the client builds features from these in a few milliseconds.
        $statuses = array_flip(Well::STATUSES);
        $origins = ['map' => 0, 'registry' => 1, 'field' => 2];
        $rows = $query->toBase()->get()->map(fn ($w) => [
            $w->code,
            $w->name,
            round((float) $w->lng, 6),
            round((float) $w->lat, 6),
            $statuses[$w->status],
            $origins[$w->origin],
            $w->risk_score === null ? null : (int) $w->risk_score,
            (int) $w->on_historical_map,
            (int) $w->is_demo,
        ]);

        return response()->json([
            'fields' => ['code', 'name', 'lng', 'lat', 'status', 'origin', 'risk', 'on_map', 'demo'],
            'statuses' => Well::STATUSES,
            'origins' => array_keys($origins),
            'rows' => $rows,
        ]);
    }

    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        if (mb_strlen($q) < 2) {
            return response()->json(['data' => []]);
        }
        $wells = Well::query()
            ->where(fn ($w) => $w->where('name', 'like', "%{$q}%")->orWhere('code', 'like', "%{$q}%")->orWhere('registry_api', 'like', "%{$q}%")->orWhere('operator', 'like', "%{$q}%")->orWhere('field_name', 'like', "%{$q}%"))
            ->orderByRaw("case status when 'candidate' then 0 when 'confirmed' then 1 when 'monitored' then 2 else 3 end")
            ->limit(12)->get();

        return response()->json(['data' => $wells->map(fn (Well $w) => Present::wellSummary($w))]);
    }

    /** The most urgent candidates, in full, for the home screen. */
    public function urgent(Request $request): JsonResponse
    {
        $limit = min(12, max(1, (int) $request->query('limit', 4)));
        $wells = Well::with(['region', 'sheet'])->where('status', 'candidate')->orderByDesc('risk_score')->orderBy('id')->limit($limit)->get();

        return response()->json(['data' => $wells->map(fn (Well $w) => Present::well($w))]);
    }

    public function show(Well $well): JsonResponse
    {
        $well->load(['region', 'sheet', 'visits.user', 'device', 'alerts' => fn ($q) => $q->limit(20), 'pluggings']);

        return response()->json(['data' => Present::well($well)]);
    }

    public function updateStatus(Request $request, Well $well): JsonResponse
    {
        $this->requireRole($request, User::DECIDERS);
        $data = $request->validate(['status' => ['required', Rule::in(Well::STATUSES)], 'note' => ['nullable', 'string', 'max:500']]);
        abort_unless($well->canMoveTo($data['status']), 422, 'transition_not_allowed');

        $well->update(['status' => $data['status']]);
        if ($data['status'] === 'plugged') {
            $well->pluggings()->create([
                'plugged_at' => now(),
                'leak_before_gph' => $well->latest_leak_gph,
                'notes' => $data['note'] ?? null,
                'is_demo' => $well->is_demo,
            ]);
        }

        return $this->show($well->fresh());
    }

    /**
     * The old-map crop around a detected symbol, cut by the Python service from
     * the original scan so it stays sharp.
     */
    public function crop(Request $request, Well $well): Response
    {
        // 120 px of sheet around the symbol by default; up to 320 for a wider look.
        $size = min(320, max(80, (int) $request->query('size', 120)));
        abort_unless($well->map_sheet_id && $well->map_row !== null, 404);
        $sheet = $well->sheet;
        $response = Http::withHeaders(['X-Internal-Token' => config('ch4nges.ml_token')])
            ->timeout(10)
            ->get(config('ch4nges.ml_url').'/crop', ['sheet' => $sheet->slug, 'row' => $well->map_row, 'col' => $well->map_col, 'size' => $size]);
        abort_unless($response->successful(), 503, 'detector_unavailable');

        return response($response->body(), 200, ['Content-Type' => 'image/png', 'Cache-Control' => 'public, max-age=86400']);
    }
}
