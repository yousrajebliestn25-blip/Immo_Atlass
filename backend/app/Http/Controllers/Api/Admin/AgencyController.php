<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AgencyResource;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AgencyController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $agencies = Agency::query()
            ->when($request->q, fn ($q, $term) => $q->where('name', 'like', "%{$term}%"))
            ->when($request->filled('verified'), fn ($q) => $q->where('is_verified', $request->boolean('verified')))
            ->with(['city', 'owner'])
            ->withCount(['agents', 'properties'])
            ->orderBy('is_verified')
            ->latest()
            ->paginate(20)
            ->withQueryString();

        return AgencyResource::collection($agencies);
    }

    public function verify(Request $request, Agency $agency): AgencyResource
    {
        $agency->verify($request->boolean('is_verified', true));

        return new AgencyResource($agency->load(['city', 'owner'])->loadCount(['agents', 'properties']));
    }
}
