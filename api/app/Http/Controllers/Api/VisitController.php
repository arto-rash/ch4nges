<?php

namespace App\Http\Controllers\Api;

use App\Models\FieldVisit;
use App\Models\User;
use App\Models\Well;
use App\Support\Flux;
use App\Support\Present;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class VisitController extends Controller
{
    /**
     * Record a site visit. The leak rate and screening group are always worked
     * out here on the server from the raw chamber readings, so a form can never
     * send its own numbers for them.
     */
    public function store(Request $request, Well $well): JsonResponse
    {
        $user = $this->requireRole($request, User::FIELD);
        $data = $request->validate([
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'gps_accuracy_m' => ['nullable', 'numeric', 'min:0'],
            'casing_found' => ['nullable', 'boolean'],
            'ch4_pct' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'ch4_ppm' => ['nullable', 'numeric', 'min:0'],
            'co2_pct' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'h2s_ppm' => ['nullable', 'numeric', 'min:0'],
            'voc_ppm' => ['nullable', 'numeric', 'min:0'],
            'chamber_volume_l' => ['nullable', 'numeric', 'min:0.5', 'max:200'],
            'chamber_minutes' => ['nullable', 'numeric', 'min:0.1', 'max:120'],
            'ambient_ppm' => ['nullable', 'numeric', 'min:0'],
            'start_ppm' => ['nullable', 'numeric', 'min:0'],
            'end_ppm' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'photo' => ['nullable', 'string', 'max:6000000'],
        ]);

        $leak = Flux::leakRate($data['chamber_volume_l'] ?? null, $data['chamber_minutes'] ?? null, $data['start_ppm'] ?? null, $data['end_ppm'] ?? null, 0.0, $data['ambient_ppm'] ?? null);
        $screening = Flux::screening($leak, $data['ch4_pct'] ?? null, $data['end_ppm'] ?? $data['ch4_ppm'] ?? null, $data['ambient_ppm'] ?? null);

        $photo = null;
        if (! empty($data['photo']) && preg_match('~^data:image/(jpeg|png|webp);base64,~', $data['photo'])) {
            $bytes = base64_decode(substr($data['photo'], strpos($data['photo'], ',') + 1), true);
            if ($bytes && getimagesizefromstring($bytes)) {
                $photo = 'visits/'.Str::random(32).'.jpg';
                Storage::disk('local')->put($photo, $bytes);
            }
        }
        unset($data['photo']);

        $visit = $well->visits()->create($data + [
            'user_id' => $user->id,
            'visited_at' => now(),
            'leak_rate_gph' => $leak,
            'screening' => $screening,
            'photo_path' => $photo,
            'is_demo' => $well->is_demo,
        ]);

        $updates = ['screening' => $screening ?? $well->screening];
        if ($leak !== null) {
            $updates['latest_leak_gph'] = $leak;
        }
        if ($well->status === 'candidate' && ($data['casing_found'] ?? false)) {
            $updates['status'] = 'confirmed';
        }
        $well->update($updates);

        return response()->json(['data' => Present::visit($visit->load('user')), 'well' => Present::wellSummary($well->fresh())], 201);
    }

    /** Live preview for the field form: the same maths as store(), nothing saved. */
    public function preview(Request $request): JsonResponse
    {
        $d = $request->validate([
            'chamber_volume_l' => ['nullable', 'numeric'], 'chamber_minutes' => ['nullable', 'numeric'],
            'start_ppm' => ['nullable', 'numeric'], 'end_ppm' => ['nullable', 'numeric'],
            'ambient_ppm' => ['nullable', 'numeric'], 'ch4_pct' => ['nullable', 'numeric'],
        ]);
        $leak = Flux::leakRate($d['chamber_volume_l'] ?? null, $d['chamber_minutes'] ?? null, $d['start_ppm'] ?? null, $d['end_ppm'] ?? null, 0.0, $d['ambient_ppm'] ?? null);

        return response()->json(['leak_rate_gph' => $leak, 'screening' => Flux::screening($leak, $d['ch4_pct'] ?? null, $d['end_ppm'] ?? null, $d['ambient_ppm'] ?? null)]);
    }

    public function photo(FieldVisit $visit): StreamedResponse
    {
        abort_unless($visit->photo_path && Storage::disk('local')->exists($visit->photo_path), 404);

        return Storage::disk('local')->response($visit->photo_path, null, ['Content-Type' => 'image/jpeg']);
    }

    /** Field worklist: open candidates ranked by risk, nearest first when a position is given. */
    public function worklist(Request $request): JsonResponse
    {
        $lat = $request->float('lat') ?: null;
        $lng = $request->float('lng') ?: null;
        $wells = Well::whereIn('status', ['candidate', 'confirmed'])->orderByDesc('risk_score')->limit(400)->get();
        if ($lat && $lng) {
            $wells = $wells->sortBy(fn (Well $w) => ($w->lat - $lat) ** 2 + (($w->lng - $lng) * cos(deg2rad($lat))) ** 2)->values();
        }

        return response()->json(['data' => $wells->take(30)->map(function (Well $w) use ($lat, $lng) {
            $item = Present::wellSummary($w);
            if ($lat && $lng) {
                $item['distance_m'] = round(6371000 * sqrt(deg2rad($w->lat - $lat) ** 2 + (deg2rad($w->lng - $lng) * cos(deg2rad($lat))) ** 2));
            }

            return $item;
        })]);
    }
}
