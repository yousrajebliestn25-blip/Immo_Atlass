<?php

namespace App\Services;

use App\Models\Property;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Single source of truth for public search: the card list and the map
 * markers always run exactly the same filters.
 */
class PropertySearchService
{
    public const MAP_MARKER_LIMIT = 500;

    public function baseQuery(array $filters, ?User $viewer = null): Builder
    {
        return Property::query()
            ->published()
            ->filter($filters)
            ->when($viewer, fn (Builder $q) => $q->withExists([
                'favoritedBy as is_favorite' => fn ($f) => $f->where('users.id', $viewer->id),
            ]));
    }

    public function paginate(array $filters, ?string $sort, int $perPage, ?User $viewer = null, bool $featuredOnly = false): LengthAwarePaginator
    {
        return $this->baseQuery($filters, $viewer)
            ->when($featuredOnly, fn (Builder $q) => $q->where('is_featured', true))
            ->with(['city', 'coverImage'])
            ->withCount('images')
            ->sorted($sort)
            ->paginate($perPage)
            ->withQueryString();
    }

    public function markers(array $filters): Collection
    {
        return $this->baseQuery($filters)
            ->with('coverImage')
            ->select([
                'id', 'slug', 'title', 'translations', 'latitude', 'longitude', 'price', 'currency', 'rent_period',
                'transaction_type', 'property_type', 'bedrooms', 'surface_area', 'land_area',
            ])
            ->limit(self::MAP_MARKER_LIMIT)
            ->get();
    }
}
