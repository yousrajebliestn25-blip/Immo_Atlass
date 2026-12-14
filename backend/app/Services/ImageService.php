<?php

namespace App\Services;

use App\Jobs\ProcessPropertyImage;
use App\Models\Property;
use App\Models\PropertyImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageService
{
    public function disk(): string
    {
        return config('filesystems.property_images_disk', 'public');
    }

    /**
     * Stores originals, creates DB rows and queues variant generation.
     *
     * @param  UploadedFile[]  $files
     * @return \Illuminate\Support\Collection<int, PropertyImage>
     */
    public function store(Property $property, array $files)
    {
        $disk = $this->disk();
        $nextOrder = (int) $property->images()->max('sort_order') + 1;
        $hasCover = $property->images()->where('is_cover', true)->exists();

        $images = DB::transaction(function () use ($property, $files, $disk, &$nextOrder, $hasCover) {
            return collect($files)->map(function (UploadedFile $file, int $i) use ($property, $disk, &$nextOrder, $hasCover) {
                $name = Str::ulid().'.'.$file->extension();
                $path = $file->storeAs("properties/{$property->id}/original", $name, $disk);
                [$width, $height] = getimagesize($file->getRealPath()) ?: [null, null];

                return $property->images()->create([
                    'disk' => $disk,
                    'path' => $path,
                    'alt_text' => $property->title,
                    'width' => $width,
                    'height' => $height,
                    'size_bytes' => $file->getSize(),
                    'sort_order' => $nextOrder++,
                    'is_cover' => ! $hasCover && $i === 0,
                ]);
            });
        });

        $images->each(fn (PropertyImage $image) => ProcessPropertyImage::dispatch($image->id));

        return $images;
    }

    public function reorder(Property $property, array $orderedIds): void
    {
        DB::transaction(function () use ($property, $orderedIds) {
            foreach (array_values($orderedIds) as $position => $id) {
                $property->images()->whereKey($id)->update(['sort_order' => $position]);
            }
        });
    }

    public function delete(PropertyImage $image): void
    {
        if ($image->disk !== 'external') {
            $paths = array_filter([$image->path, ...array_values($image->variants ?? [])]);
            Storage::disk($image->disk)->delete($paths);
        }

        $wasCover = $image->is_cover;
        $propertyId = $image->property_id;
        $image->delete();

        if ($wasCover) {
            PropertyImage::query()->where('property_id', $propertyId)->orderBy('sort_order')->first()?->makeCover();
        }
    }
}
