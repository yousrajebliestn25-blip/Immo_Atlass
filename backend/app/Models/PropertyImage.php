<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class PropertyImage extends Model
{
    public const SIZES = ['thumb' => 480, 'md' => 1024, 'lg' => 1920];

    protected $fillable = [
        'property_id', 'disk', 'path', 'variants', 'alt_text', 'width',
        'height', 'size_bytes', 'sort_order', 'is_cover',
    ];

    protected function casts(): array
    {
        return [
            'variants' => 'array',
            'is_cover' => 'boolean',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /**
     * Returns the URL of a size variant, falling back to the original while variants are processing.
     */
    public function url(string $size = 'lg'): string
    {
        if ($this->disk === 'external') {
            // Seeded Unsplash images: ask the CDN for the right width.
            $width = self::SIZES[$size] ?? 1600;

            return preg_replace('/([?&])w=\d+/', '$1w='.$width, $this->path) ?? $this->path;
        }

        $path = $this->variants[$size] ?? $this->path;

        return Storage::disk($this->disk)->url($path);
    }

    public function makeCover(): void
    {
        static::query()
            ->where('property_id', $this->property_id)
            ->whereKeyNot($this->id)
            ->update(['is_cover' => false]);

        $this->update(['is_cover' => true]);
    }
}
