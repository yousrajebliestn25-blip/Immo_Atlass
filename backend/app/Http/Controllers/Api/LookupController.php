<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CityResource;
use App\Http\Resources\FeatureResource;
use App\Models\Agency;
use App\Models\City;
use App\Models\Feature;
use App\Models\Property;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Cache;

class LookupController extends Controller
{
    public function cities(): AnonymousResourceCollection
    {
        $cities = Cache::remember('lookup.cities', 3600, fn () => City::query()
            ->withCount(['properties' => fn ($q) => $q->published()])
            ->orderByDesc('properties_count')
            ->orderBy('name')
            ->get());

        return CityResource::collection($cities);
    }

    public function features(): AnonymousResourceCollection
    {
        return FeatureResource::collection(
            Cache::remember('lookup.features', 3600, fn () => Feature::orderBy('category')->orderBy('name')->get())
        );
    }

    /** Homepage trust counters. */
    public function stats(): JsonResponse
    {
        return response()->json(['data' => Cache::remember('lookup.stats', 600, fn () => [
            'listings' => Property::published()->count(),
            'cities' => City::has('properties')->count(),
            'agencies' => Agency::where('is_verified', true)->count(),
        ])]);
    }
}
