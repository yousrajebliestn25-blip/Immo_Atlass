<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Property */
class PropertyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $viewer = $request->user();
        $canSeeModeration = $viewer && $viewer->canManage($this->resource);

        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'slug' => $this->slug,
            'title' => $this->localized('title'),
            'description' => $this->when($this->relationLoaded('features'), $this->localized('description')),
            'excerpt' => array_map(fn ($text) => str($text)->limit(140)->toString(), $this->localized('description') ?? []),
            'transaction_type' => $this->transaction_type->value,
            'property_type' => $this->property_type->value,
            'price' => (float) $this->price,
            'currency' => $this->currency,
            'rent_period' => $this->rent_period,
            'price_per_sqm' => $this->pricePerSqm(),
            'surface_area' => $this->surface_area,
            'land_area' => $this->land_area,
            'bedrooms' => $this->bedrooms,
            'bathrooms' => $this->bathrooms,
            'floor' => $this->floor,
            'year_built' => $this->year_built,
            'parking_spaces' => $this->parking_spaces,
            'is_furnished' => $this->is_furnished,
            'address' => $this->localized('address'),
            'neighborhood' => $this->localized('neighborhood'),
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'status' => $this->status->value,
            'is_featured' => $this->is_featured,
            'views_count' => $this->views_count,
            'published_at' => $this->published_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),

            'is_favorite' => (bool) ($this->is_favorite ?? false),
            'cover' => $this->whenLoaded('coverImage', fn () => $this->coverImage ? [
                'url' => $this->coverImage->url('md'),
                'thumb' => $this->coverImage->url('thumb'),
            ] : null),
            'images_count' => $this->whenCounted('images'),
            'inquiries_count' => $this->whenCounted('inquiries'),
            'favorites_count' => $this->whenCounted('favoritedBy'),

            'city' => new CityResource($this->whenLoaded('city')),
            'images' => PropertyImageResource::collection($this->whenLoaded('images')),
            'features' => FeatureResource::collection($this->whenLoaded('features')),
            'agent' => new UserResource($this->whenLoaded('owner')),
            'agency' => new AgencyResource($this->whenLoaded('agency')),

            // Owner / admin only
            'moderation_status' => $this->when($canSeeModeration, $this->moderation_status->value),
            'rejection_reason' => $this->when($canSeeModeration, $this->localized('rejection_reason')),
            'reviewed_at' => $this->when($canSeeModeration, $this->reviewed_at?->toIso8601String()),
            'moderation_logs' => ModerationLogResource::collection($this->whenLoaded('moderationLogs')),
        ];
    }
}
