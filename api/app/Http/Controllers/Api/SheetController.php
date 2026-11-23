<?php

namespace App\Http\Controllers\Api;

use App\Models\MapSheet;
use App\Models\Region;
use App\Support\Present;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class SheetController extends Controller
{
    public function regions(): JsonResponse
    {
        return response()->json(['data' => Region::orderBy('id')->get()->map(fn (Region $r) => [
            'slug' => $r->slug, 'name' => $r->name, 'country' => $r->country, 'kind' => $r->kind,
            'bounds' => $r->bounds, 'summary' => $r->summary, 'is_demo' => $r->is_demo,
        ])]);
    }

    public function index(): JsonResponse
    {
        return response()->json(['data' => MapSheet::with('region')->orderBy('id')->get()->map(fn (MapSheet $s) => Present::sheet($s) + ['region' => $s->region->slug])]);
    }

    public function show(MapSheet $sheet): JsonResponse
    {
        $counts = $sheet->wells()->selectRaw('origin, status, count(*) as n')->groupBy('origin', 'status')->get();

        return response()->json(['data' => Present::sheet($sheet) + ['counts' => $counts]]);
    }

    public function image(MapSheet $sheet): BinaryFileResponse
    {
        $path = rtrim(config('ch4nges.pipeline_out'), '/').'/'.$sheet->image_path;
        abort_unless(is_file($path), 404);

        return response()->file($path, ['Content-Type' => 'image/jpeg', 'Cache-Control' => 'public, max-age=604800']);
    }

    /**
     * Live detection on a window of a sheet, run by the Python service. The
     * result is returned for display only; it is not saved as wells.
     */
    public function detect(Request $request, MapSheet $sheet): JsonResponse
    {
        $this->requireRole($request, ['regulator', 'admin', 'field']);
        $data = $request->validate([
            'west' => ['required', 'numeric'], 'south' => ['required', 'numeric'],
            'east' => ['required', 'numeric', 'gt:west'], 'north' => ['required', 'numeric', 'gt:south'],
        ]);
        $response = Http::withHeaders(['X-Internal-Token' => config('ch4nges.ml_token')])
            ->timeout(30)
            ->post(config('ch4nges.ml_url').'/detect', ['sheet' => $sheet->slug] + $data);
        abort_unless($response->successful(), 503, 'detector_unavailable');

        return response()->json($response->json());
    }
}
