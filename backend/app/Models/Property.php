<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use App\Enums\ListingStatus;
use App\Enums\ModerationAction;
use App\Enums\ModerationStatus;
use App\Enums\PropertyType;
use App\Enums\TransactionType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class Property extends Model
{
    use HasTranslations;

    use SoftDeletes;

    /** Fields whose change sends an approved listing back to moderation. */
    public const SENSITIVE_FIELDS = [
        'title', 'description', 'price', 'property_type', 'transaction_type',
        'latitude', 'longitude', 'city_id',
    ];

    protected $fillable = [
        'user_id', 'agency_id', 'city_id', 'title', 'description', 'transaction_type',
        'property_type', 'price', 'currency', 'rent_period', 'surface_area', 'land_area',
        'bedrooms', 'bathrooms', 'floor', 'year_built', 'parking_spaces', 'is_furnished',
        'address', 'neighborhood', 'latitude', 'longitude', 'status', 'is_featured', 'translations',
    ];

    public const TRANSLATABLE_INPUT = ['title', 'description', 'neighborhood', 'address'];

    /** Mirrors the column default, so a freshly created listing can be serialised. */
    protected $attributes = ['status' => 'available'];

    protected function casts(): array
    {
        return [
            'transaction_type' => TransactionType::class,
            'property_type' => PropertyType::class,
            'status' => ListingStatus::class,
            'moderation_status' => ModerationStatus::class,
            'price' => 'decimal:2',
            'surface_area' => 'float',
            'land_area' => 'float',
            'latitude' => 'float',
            'longitude' => 'float',
            'is_furnished' => 'boolean',
            'is_featured' => 'boolean',
            'reviewed_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Property $property) {
            $property->reference ??= static::nextReference();
            $property->slug ??= Str::slug(Str::limit($property->title, 120, '')).'-'.Str::lower(Str::random(6));
            $property->moderation_status ??= ModerationStatus::Pending;
        });
    }

    public static function nextReference(): string
    {
        $next = (int) (static::withTrashed()->max('id') ?? 0) + 4201;

        return sprintf('IMM-%s-%06d', now()->year, $next);
    }

    /* ───────────── Relationships ───────────── */

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function images(): HasMany
    {
        return $this->hasMany(PropertyImage::class)->orderBy('sort_order');
    }

    public function coverImage(): HasOne
    {
        return $this->hasOne(PropertyImage::class)->ofMany(
            ['is_cover' => 'max', 'id' => 'min'],
        );
    }

    public function features(): BelongsToMany
    {
        return $this->belongsToMany(Feature::class);
    }

    public function inquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class);
    }

    public function favoritedBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'favorites')->withPivot('created_at');
    }

    public function moderationLogs(): HasMany
    {
        return $this->hasMany(ModerationLog::class)->latest('created_at');
    }

    public function dailyViews(): HasMany
    {
        return $this->hasMany(PropertyView::class);
    }

    /* ───────────── Scopes ───────────── */

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('moderation_status', ModerationStatus::Approved->value);
    }

    /**
     * Applies validated search filters. Keys match SearchPropertiesRequest.
     */
    public function scopeFilter(Builder $query, array $filters): Builder
    {
        return $query
            ->when($filters['city'] ?? null, fn (Builder $q, $city) => $q->whereHas('city', fn ($c) => $c->where('slug', $city)))
            ->when($filters['transaction'] ?? null, fn (Builder $q, $v) => $q->where('transaction_type', $v))
            ->when($filters['type'] ?? null, fn (Builder $q, $v) => $q->whereIn('property_type', (array) $v))
            ->when($filters['status'] ?? null, fn (Builder $q, $v) => $q->where('status', $v))
            ->when(isset($filters['min_price']), fn (Builder $q) => $q->where('price', '>=', $filters['min_price']))
            ->when(isset($filters['max_price']), fn (Builder $q) => $q->where('price', '<=', $filters['max_price']))
            ->when(isset($filters['min_area']), fn (Builder $q) => $q->whereRaw('COALESCE(surface_area, land_area) >= ?', [$filters['min_area']]))
            ->when(isset($filters['max_area']), fn (Builder $q) => $q->whereRaw('COALESCE(surface_area, land_area) <= ?', [$filters['max_area']]))
            ->when(isset($filters['bedrooms']), fn (Builder $q) => $q->where('bedrooms', '>=', $filters['bedrooms']))
            ->when(isset($filters['bathrooms']), fn (Builder $q) => $q->where('bathrooms', '>=', $filters['bathrooms']))
            ->when($filters['furnished'] ?? null, fn (Builder $q) => $q->where('is_furnished', true))
            ->when($filters['features'] ?? null, function (Builder $q, $slugs) {
                foreach ((array) $slugs as $slug) {
                    $q->whereHas('features', fn ($f) => $f->where('slug', $slug));
                }
            })
            ->when($filters['q'] ?? null, fn (Builder $q, $term) => $q->search($term))
            ->when($filters['bbox'] ?? null, fn (Builder $q, $bbox) => $q->withinBounds($bbox));
    }

    public function scopeSearch(Builder $query, string $term): Builder
    {
        if (DB::getDriverName() === 'mysql') {
            return $query->where(fn ($q) => $q
                ->whereFullText(['title', 'description', 'neighborhood'], $term)
                ->orWhereRaw('LOWER(CAST(translations AS CHAR)) LIKE ?', ['%'.mb_strtolower($term).'%']));
        }

        return $query->where(fn ($q) => $q
            ->where('title', 'like', "%{$term}%")
            ->orWhereRaw('LOWER(CAST(translations AS CHAR)) LIKE ?', ['%'.mb_strtolower($term).'%'])
            ->orWhere('neighborhood', 'like', "%{$term}%")
            ->orWhere('reference', 'like', "%{$term}%"));
    }

    /**
     * @param  string|array  $bbox  "south,west,north,east"
     */
    public function scopeWithinBounds(Builder $query, string|array $bbox): Builder
    {
        [$south, $west, $north, $east] = array_map('floatval', is_array($bbox) ? $bbox : explode(',', $bbox));

        return $query
            ->whereBetween('latitude', [$south, $north])
            ->whereBetween('longitude', [$west, $east]);
    }

    public function scopeSorted(Builder $query, ?string $sort): Builder
    {
        return match ($sort) {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            'area_desc' => $query->orderByRaw('COALESCE(surface_area, land_area) DESC'),
            'popular' => $query->orderByDesc('views_count'),
            default => $query->orderByDesc('is_featured')->orderByDesc('published_at')->orderByDesc('id'),
        };
    }

    /* ───────────── Domain behaviour ───────────── */

    public function isPublic(): bool
    {
        return $this->moderation_status === ModerationStatus::Approved;
    }

    public function approve(User $admin): void
    {
        $this->forceFill([
            'moderation_status' => ModerationStatus::Approved,
            'rejection_reason' => null,
            'translations' => collect($this->translations)->except('rejection_reason')->all(),
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
            'published_at' => $this->published_at ?? now(),
        ])->save();

        $this->log(ModerationAction::Approved, $admin);
    }

    public function reject(User $admin, string $reason): void
    {
        $this->forceFill([
            'moderation_status' => ModerationStatus::Rejected,
            'rejection_reason' => $reason,
            'translations' => collect($this->translations)->except('rejection_reason')->all(),
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
        ])->save();

        $this->log(ModerationAction::Rejected, $admin, $reason);
    }

    public function sendBackToModeration(User $actor, ModerationAction $action = ModerationAction::Resubmitted): void
    {
        $this->forceFill(['moderation_status' => ModerationStatus::Pending])->save();
        $this->log($action, $actor);
    }

    public function markAs(ListingStatus $status): void
    {
        $this->update(['status' => $status]);
    }

    public function pricePerSqm(): ?float
    {
        $area = $this->surface_area ?: $this->land_area;

        if (! $area || $this->transaction_type === TransactionType::Rent) {
            return null;
        }

        return round((float) $this->price / $area, 0);
    }

    public function log(ModerationAction $action, ?User $actor, ?string $note = null): ModerationLog
    {
        return $this->moderationLogs()->create([
            'actor_id' => $actor?->id,
            'action' => $action,
            'note' => $note,
            'created_at' => now(),
        ]);
    }
}
