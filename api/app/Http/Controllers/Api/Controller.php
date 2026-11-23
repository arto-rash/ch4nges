<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\Request;

abstract class Controller
{
    protected function viewer(Request $request): ?User
    {
        return auth('sanctum')->user();
    }

    /** Stop unless the signed-in user has one of the given roles. */
    protected function requireRole(Request $request, array $roles): User
    {
        $user = $request->user();
        abort_unless($user && $user->hasRole(...$roles), 403, 'role_not_allowed');

        return $user;
    }
}
