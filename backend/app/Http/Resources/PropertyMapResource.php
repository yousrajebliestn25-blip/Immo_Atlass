<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Lightweight payload for map markers (hundreds per request).
 *
 * @mixin \App\Models\Property
 */
class PropertyMapResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->localized('title'),
            'lat' => $this->latitude,
            'lng' => $this->longitude,
            'price' => (float) $this->price,
            'currency' => $this->currency,
            'rent_period' => $this->rent_period,
            'transaction_type' => $this->transaction_type->value,
            'property_type' => $this->property_type->value,
            'bedrooms' => $this->bedrooms,
            'surface_area' => $this->surface_area ?? $this->land_area,
            'thumb' => $this->coverImage?->url('thumb'),
        ];
    }
}
