<?php

namespace App\Models;

use App\Enums\RoleSlug;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    /** Folder of uploaded photos on the "public" disk. */
    public const AVATAR_DIR = 'avatars';

    protected $fillable = [
        'role_id', 'agency_id', 'city_id', 'name', 'email', 'phone', 'whatsapp', 'address',
        'avatar_path', 'password', 'is_active', 'last_login_at',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected $with = ['role'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'is_active' => 'boolean',
            'password' => 'hashed',
        ];
    }

    /* ───────────── Relationships ───────────── */

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function ownedAgency(): HasOne
    {
        return $this->hasOne(Agency::class, 'owner_id');
    }

    public function properties(): HasMany
    {
        return $this->hasMany(Property::class);
    }

    public function favorites(): BelongsToMany
    {
        return $this->belongsToMany(Property::class, 'favorites')->withPivot('created_at');
    }

    public function receivedInquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class, 'recipient_id');
    }

    public function sentInquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class, 'sender_id');
    }

    /* ───────────── Domain helpers ───────────── */

    public function hasRole(RoleSlug|string ...$slugs): bool
    {
        $current = $this->role?->slug;

        foreach ($slugs as $slug) {
            if ($current === ($slug instanceof RoleSlug ? $slug->value : $slug)) {
                return true;
            }
        }

        return false;
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(RoleSlug::Admin);
    }

    public function canPublish(): bool
    {
        return $this->hasRole(RoleSlug::Agency, RoleSlug::Owner, RoleSlug::Admin);
    }

    /**
     * Agency owners can manage every listing of their agency; agents and owners only their own.
     */
    public function canManage(Property $property): bool
    {
        if ($this->isAdmin() || $property->user_id === $this->id) {
            return true;
        }

        return $property->agency_id !== null
            && $this->ownedAgency?->id === $property->agency_id;
    }

    /** Signs the account out everywhere except the given session (all sessions when null). */
    public function endOtherSessions(?string $keepSessionId = null): void
    {
        $this->tokens()->delete();

        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $this->id)
                ->when($keepSessionId, fn ($q) => $q->where('id', '!=', $keepSessionId))
                ->delete();
        }
    }

    public function toggleFavorite(Property $property): bool
    {
        $result = $this->favorites()->toggle([$property->id => ['created_at' => now()]]);

        return count($result['attached']) > 0;
    }

    /** Removes an uploaded photo. External URLs (seeded accounts) are not ours to delete. */
    public static function deleteAvatarFile(?string $path): void
    {
        if ($path && Str::startsWith($path, self::AVATAR_DIR.'/')) {
            Storage::disk('public')->delete($path);
        }
    }

    public function avatarUrl(): ?string
    {
        if (! $this->avatar_path) {
            return null;
        }

        return Str::startsWith($this->avatar_path, ['http://', 'https://'])
            ? $this->avatar_path
            : Storage::disk('public')->url($this->avatar_path);
    }
}
