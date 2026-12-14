<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class FavoriteController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $favorites = $request->user()->favorites()
            ->published()
            ->with(['city', 'coverImage'])
            ->orderByPivot('created_at', 'desc')
            ->paginate(24);

        $favorites->getCollection()->each(fn ($p) => $p->is_favorite = true);

        return PropertyResource::collection($favorites);
    }

    /** IDs only — lets the SPA paint hearts on every card with one request. */
    public function ids(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->favorites()->pluck('properties.id')]);
    }

    public function store(Request $request, Property $property): JsonResponse
    {
        abort_unless($property->isPublic(), 404);

        $request->user()->favorites()->syncWithoutDetaching([$property->id => ['created_at' => now()]]);

        return response()->json(['data' => ['property_id' => $property->id, 'is_favorite' => true]], 201);
    }

    public function destroy(Request $request, Property $property): JsonResponse
    {
        $request->user()->favorites()->detach($property->id);

        return response()->json(['data' => ['property_id' => $property->id, 'is_favorite' => false]]);
    }
}
