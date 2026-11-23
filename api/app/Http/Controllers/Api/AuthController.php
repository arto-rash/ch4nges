<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $user = User::where('email', strtolower($data['email']))->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'invalid_credentials']);
        }

        return response()->json($this->session($user));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['ok' => true]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $this->present($request->user())]);
    }

    public function demoAccounts(): JsonResponse
    {
        abort_unless(config('ch4nges.demo_logins'), 404);

        return response()->json(['data' => User::where('email', 'like', '%@ch4nges.demo')->orderBy('id')->get()
            ->map(fn (User $u) => ['email' => $u->email, 'name' => $u->name, 'role' => $u->role, 'organisation' => $u->organisation])]);
    }

    public function demoLogin(Request $request): JsonResponse
    {
        abort_unless(config('ch4nges.demo_logins'), 404);
        $data = $request->validate(['email' => ['required', 'email', 'ends_with:@ch4nges.demo']]);

        return response()->json($this->session(User::where('email', $data['email'])->firstOrFail()));
    }

    private function session(User $user): array
    {
        return ['token' => $user->createToken('web')->plainTextToken, 'user' => $this->present($user)];
    }

    private function present(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'organisation' => $user->organisation,
            'is_demo' => $user->isDemo(),
        ];
    }
}
