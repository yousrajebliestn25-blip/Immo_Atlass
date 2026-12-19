<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class Agency extends Model
{
    use HasTranslations;

    use SoftDeletes;

    protected $fillable = [
        'translations',
        'owner_id', 'city_id', 'name', 'slug', 'registration_number', 'description',
        'logo_path', 'phone', 'email', 'website', 'address', 'is_verified', 'verified_at',
    ];

    protected function casts(): array
    {
        return [
            'is_verified' => 'boolean',
            'verified_at' => 'datetime',
        ];
    }

    /** Creates the agency of a new agency account and attaches its owner to it. */
    public static function createForOwner(User $owner, string $name, ?int $cityId = null): self
    {
        $agency = static::create([
            'owner_id' => $owner->id,
            'city_id' => $cityId,
            'name' => $name,
            'slug' => (Str::slug($name) ?: 'agence').'-'.Str::lower(Str::random(4)),
            'email' => $owner->email,
            'phone' => $owner->phone,
        ]);
        $owner->update(['agency_id' => $agency->id]);

        return $agency;
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function agents(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function properties(): HasMany
    {
        return $this->hasMany(Property::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function verify(bool $verified = true): void
    {
        $this->forceFill([
            'is_verified' => $verified,
            'verified_at' => $verified ? now() : null,
        ])->save();
    }

    public function logoUrl(): ?string
    {
        if (! $this->logo_path) {
            return null;
        }

        return Str::startsWith($this->logo_path, ['http://', 'https://'])
            ? $this->logo_path
            : Storage::disk('public')->url($this->logo_path);
    }
}
