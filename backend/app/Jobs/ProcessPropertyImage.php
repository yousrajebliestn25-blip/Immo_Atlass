<?php

namespace App\Jobs;

use App\Models\PropertyImage;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * Generates WebP variants (thumb / md / lg) with GD so the frontend never
 * downloads a 6 MB original for a 400px card.
 */
class ProcessPropertyImage implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 120;

    public function __construct(public int $imageId) {}

    public function handle(): void
    {
        $image = PropertyImage::find($this->imageId);

        if (! $image || $image->disk === 'external') {
            return;
        }

        $disk = Storage::disk($image->disk);
        $source = @imagecreatefromstring($disk->get($image->path));

        if ($source === false) {
            throw new RuntimeException("Unreadable image #{$image->id}");
        }

        $width = imagesx($source);
        $height = imagesy($source);
        $variants = [];

        foreach (PropertyImage::SIZES as $name => $targetWidth) {
            $ratio = min(1, $targetWidth / $width);
            $w = (int) round($width * $ratio);
            $h = (int) round($height * $ratio);

            $canvas = imagecreatetruecolor($w, $h);
            imagecopyresampled($canvas, $source, 0, 0, 0, 0, $w, $h, $width, $height);

            ob_start();
            imagewebp($canvas, null, $name === 'thumb' ? 72 : 80);
            $binary = ob_get_clean();
            imagedestroy($canvas);

            $path = sprintf('properties/%d/%s/%s.webp', $image->property_id, $name, pathinfo($image->path, PATHINFO_FILENAME));
            $disk->put($path, $binary, 'public');
            $variants[$name] = $path;
        }

        imagedestroy($source);

        $image->update(['variants' => $variants, 'width' => $width, 'height' => $height]);
    }
}
