<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\RoleSlug;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\Agency;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'role' => ['nullable', Rule::in(RoleSlug::values())],
            'q' => ['nullable', 'string', 'max:100'],
            'active' => ['nullable', 'boolean'],
        ]);

        $users = User::query()
            ->when($request->role, fn ($q, $slug) => $q->whereRelation('role', 'slug', $slug))
            ->when($request->q, fn ($q, $term) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$term}%")
                ->orWhere('email', 'like', "%{$term}%")
                ->orWhere('phone', 'like', "%{$term}%")))
            ->when($request->filled('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
            ->with('agency')
            ->withCount('properties')
            ->latest()
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return UserResource::collection($users);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'role_id' => Role::idFor($data['role']),
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'whatsapp' => $data['phone'] ?? null,
                'password' => $data['password'],
                'is_active' => true,
            ]);
            $this->ensureAgency($user, $data);

            return $user;
        });

        return (new UserResource($user->load('role', 'agency')->loadCount('properties')))
            ->response()->setStatusCode(201);
    }

    /** PUT replaces the editable details; PATCH is used for the quick role / suspend controls. */
    public function update(UpdateUserRequest $request, User $user): UserResource
    {
        $data = $request->validated();

        DB::transaction(function () use ($data, $user) {
            $user->fill(collect($data)->only(['name', 'email', 'phone', 'is_active'])->all());

            if (array_key_exists('phone', $data) && (! $user->whatsapp || $user->whatsapp === $user->getOriginal('phone'))) {
                $user->whatsapp = $data['phone'];
            }
            if (isset($data['role'])) {
                $user->role_id = Role::idFor($data['role']);
            }
            if (filled($data['password'] ?? null)) {
                $user->password = $data['password'];
            }
            $user->save();

            if (isset($data['role'])) {
                $this->ensureAgency($user->load('role'), $data);
            }

            // Suspension and password resets take effect immediately.
            if (! $user->is_active || filled($data['password'] ?? null)) {
                $user->endOtherSessions();
            }
        });

        return new UserResource($user->load('role', 'agency')->loadCount('properties'));
    }

    /**
     * Soft-deletes the account and takes its listings offline. The e-mail address is
     * released so it can be used again (the original stays readable in the archived row).
     */
    public function destroy(Request $request, User $user): JsonResponse
    {
        app()->setLocale($request->getPreferredLanguage(['fr', 'ar', 'en']));
        abort_if($user->is($request->user()), 422, __('account.selfDelete'));

        DB::transaction(function () use ($user) {
            $user->properties()->get()->each->delete();

            if ($agency = $user->ownedAgency) {
                // Agents keep their own accounts and listings, now unaffiliated.
                User::where('agency_id', $agency->id)->update(['agency_id' => null]);
                $agency->properties()->update(['agency_id' => null]);
                $agency->delete();
            }

            $user->endOtherSessions();
            $user->forceFill([
                'email' => mb_substr("deleted.{$user->id}.{$user->email}", 0, 255),
                'remember_token' => null,
            ])->save();
            $user->delete();
        });

        return response()->json(null, 204);
    }

    /** An "agency" account needs an agency to publish under. */
    private function ensureAgency(User $user, array $data): void
    {
        if (! $user->hasRole(RoleSlug::Agency) || $user->agency_id || $user->ownedAgency()->exists()) {
            return;
        }

        Agency::createForOwner($user, ($data['agency_name'] ?? null) ?: $user->name);
    }
}
