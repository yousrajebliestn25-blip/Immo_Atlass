<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Property\SearchPropertiesRequest;
use App\Http\Resources\PropertyMapResource;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use App\Models\PropertyView;
use App\Services\PropertySearchService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Gate;

class PropertyController extends Controller
{
    public function __construct(private readonly PropertySearchService $search) {}

    /** GET /api/properties — paginated cards. */
    public function index(SearchPropertiesRequest $request): AnonymousResourceCollection
    {
        $results = $this->search->paginate(
            $request->filters(),
            $request->input('sort'),
            (int) $request->input('per_page', 12),
            $request->user(),
            $request->boolean('featured'),
        );

        return PropertyResource::collection($results);
    }

    /** GET /api/properties/map — lightweight markers, same filters. */
    public function map(SearchPropertiesRequest $request): AnonymousResourceCollection
    {
        return PropertyMapResource::collection($this->search->markers($request->filters()));
    }

    /** GET /api/properties/{slug} */
    public function show(Request $request, string $slug): PropertyResource
    {
        $property = Property::query()
            ->where('slug', $slug)
            ->with(['city', 'images', 'features', 'owner.agency', 'agency', 'coverImage'])
            ->when($request->user(), fn ($q, $user) => $q->withExists([
                'favoritedBy as is_favorite' => fn ($f) => $f->where('users.id', $user->id),
            ]))
            ->firstOrFail();

        Gate::authorize('view', $property);

        // Count one view per visitor per listing per 6 hours.
        $visitorKey = 'pv:'.$property->id.':'.sha1($request->ip().$request->userAgent());
        if ($property->isPublic() && Cache::add($visitorKey, 1, now()->addHours(6))) {
            PropertyView::record($property);
        }

        return new PropertyResource($property);
    }

    /** GET /api/properties/{slug}/similar */
    public function similar(Request $request, string $slug): AnonymousResourceCollection
    {
        $property = Property::published()->where('slug', $slug)->firstOrFail();

        $similar = Property::published()
            ->whereKeyNot($property->id)
            ->where('city_id', $property->city_id)
            ->where('transaction_type', $property->transaction_type)
            ->where('property_type', $property->property_type)
            ->with(['city', 'coverImage'])
            ->orderByRaw('ABS(price - ?)', [$property->price])
            ->limit(4)
            ->get();

        return PropertyResource::collection($similar);
    }
}
