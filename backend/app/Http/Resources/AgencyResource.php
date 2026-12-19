<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Agency */
class AgencyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->localized('description'),
            'logo_url' => $this->logoUrl(),
            // Direct contact details are for signed-in users only.
            'has_phone' => filled($this->phone),
            'phone' => $this->when($request->user() !== null, $this->phone),
            'email' => $this->when($request->user() !== null, $this->email),
            'website' => $this->website,
            'address' => $this->localized('address'),
            'registration_number' => $this->when($request->user()?->isAdmin(), $this->registration_number),
            'is_verified' => $this->is_verified,
            'verified_at' => $this->verified_at?->toIso8601String(),
            'city' => new CityResource($this->whenLoaded('city')),
            'owner' => new UserResource($this->whenLoaded('owner')),
            'agents_count' => $this->whenCounted('agents'),
            'properties_count' => $this->whenCounted('properties'),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
