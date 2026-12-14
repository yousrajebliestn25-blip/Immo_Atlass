<?php

namespace App\Http\Controllers\Api;

use App\Enums\RoleSlug;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\Agency;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'role_id' => Role::idFor($data['account_type']),
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'whatsapp' => $data['phone'] ?? null,
                'password' => $data['password'],
            ]);

            if ($data['account_type'] === RoleSlug::Agency->value) {
                $agency = Agency::create([
                    'owner_id' => $user->id,
                    'city_id' => $data['city_id'] ?? null,
                    'name' => $data['agency_name'],
                    'slug' => Str::slug($data['agency_name']).'-'.Str::lower(Str::random(4)),
                    'email' => $user->email,
                    'phone' => $user->phone,
                ]);
                $user->update(['agency_id' => $agency->id]);
            }

            return $user;
        });

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return (new UserResource($user->load('agency', 'ownedAgency')))
            ->response()->setStatusCode(201);
    }

    public function login(LoginRequest $request): UserResource
    {
        $request->authenticate();
        $request->session()->regenerate();

        $user = $request->user();
        $user->forceFill(['last_login_at' => now()])->save();

        return new UserResource($user->load('agency', 'ownedAgency'));
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user()->load('agency', 'ownedAgency'));
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logged out.']);
    }
}
