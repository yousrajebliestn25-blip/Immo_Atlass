<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\PropertyImage */
class PropertyImageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'url' => $this->url('lg'),
            'md' => $this->url('md'),
            'thumb' => $this->url('thumb'),
            'alt' => $this->alt_text,
            'width' => $this->width,
            'height' => $this->height,
            'is_cover' => $this->is_cover,
            'sort_order' => $this->sort_order,
            'processing' => $this->disk !== 'external' && empty($this->variants),
        ];
    }
}
