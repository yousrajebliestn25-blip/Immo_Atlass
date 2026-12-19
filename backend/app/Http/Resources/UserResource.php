<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $viewer = $request->user();
        $showPrivate = $viewer && ($viewer->id === $this->id || $viewer->isAdmin());

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->when($showPrivate, $this->email),
            // Numbers are for signed-in users only; guests just learn that one exists.
            'has_phone' => filled($this->whatsapp) || filled($this->phone),
            'phone' => $this->when($viewer !== null, $this->phone),
            'whatsapp' => $this->when($viewer !== null, $this->whatsapp),
            'address' => $this->when($showPrivate, $this->address),
            'city_id' => $this->when($showPrivate, $this->city_id),
            'avatar_url' => $this->avatarUrl(),
            'role' => [
                'slug' => $this->role?->slug,
                'name' => $this->role?->name,
            ],
            'agency' => new AgencyResource($this->whenLoaded('agency')),
            'owned_agency' => new AgencyResource($this->whenLoaded('ownedAgency')),
            'is_active' => $this->when($showPrivate, $this->is_active),
            'listings_count' => $this->whenCounted('properties'),
            'last_login_at' => $this->when($showPrivate, $this->last_login_at?->toIso8601String()),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
