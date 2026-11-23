<?php

namespace App\Http\Controllers\Api;

use App\Models\Alert;
use App\Support\Present;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlertController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $open = $request->query('state', 'open') === 'open';
        $alerts = Alert::with(['well', 'device'])
            ->when($open, fn ($q) => $q->whereNull('acknowledged_at'))
            ->orderByRaw("case severity when 'critical' then 0 when 'warning' then 1 else 2 end")
            ->latest('triggered_at')->limit(100)->get();

        return response()->json(['data' => $alerts->map(fn (Alert $a) => Present::alert($a)), 'open' => Alert::whereNull('acknowledged_at')->count()]);
    }

    public function acknowledge(Request $request, Alert $alert): JsonResponse
    {
        $user = $this->requireRole($request, ['field', 'regulator', 'admin']);
        $alert->update(['acknowledged_at' => now(), 'acknowledged_by' => $user->id]);

        return response()->json(['data' => Present::alert($alert->load(['well', 'device']))]);
    }
}
