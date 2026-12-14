<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\ModerationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RejectListingRequest;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use App\Notifications\ListingReviewed;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

class ModerationController extends Controller
{
    /** GET /api/admin/listings?moderation=pending */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'moderation' => ['nullable', Rule::enum(ModerationStatus::class)],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $listings = Property::query()
            ->when($request->input('moderation', 'pending'), fn ($q, $v) => $q->where('moderation_status', $v))
            ->when($request->q, fn ($q, $term) => $q->where(fn ($w) => $w
                ->where('title', 'like', "%{$term}%")->orWhere('reference', 'like', "%{$term}%")))
            ->with(['city', 'coverImage', 'owner', 'agency', 'images', 'features', 'moderationLogs.actor'])
            ->oldest('updated_at') // FIFO queue
            ->paginate(20)
            ->withQueryString();

        return PropertyResource::collection($listings);
    }

    public function approve(Request $request, Property $property): PropertyResource
    {
        $property->approve($request->user());
        $property->owner->notify(new ListingReviewed($property));
        Cache::forget('lookup.stats');

        return new PropertyResource($property->load(['city', 'coverImage']));
    }

    public function reject(RejectListingRequest $request, Property $property): PropertyResource
    {
        $property->reject($request->user(), $request->validated('reason'));
        $property->owner->notify(new ListingReviewed($property));

        return new PropertyResource($property->load(['city', 'coverImage']));
    }

    public function feature(Request $request, Property $property): PropertyResource
    {
        $property->forceFill(['is_featured' => $request->boolean('is_featured', ! $property->is_featured)])->save();

        return new PropertyResource($property->load(['city', 'coverImage']));
    }
}
