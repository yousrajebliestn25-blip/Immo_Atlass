<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Inquiry */
class InquiryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'message' => $this->localized('message'),
            'channel' => $this->channel->value,
            'status' => $this->status->value,
            'is_read' => $this->read_at !== null,
            'read_at' => $this->read_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'property' => $this->whenLoaded('property', fn () => [
                'id' => $this->property->id,
                'slug' => $this->property->slug,
                'title' => $this->property->localized('title'),
                'reference' => $this->property->reference,
                'thumb' => $this->property->coverImage?->url('thumb'),
            ]),
        ];
    }
}
