<?php

namespace App\Http\Controllers\Api\Dashboard;

use App\Http\Controllers\Controller;
use App\Http\Requests\Property\ReorderImagesRequest;
use App\Http\Requests\Property\UploadImagesRequest;
use App\Http\Resources\PropertyImageResource;
use App\Models\Property;
use App\Models\PropertyImage;
use App\Services\ImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class PropertyImageController extends Controller
{
    public function __construct(private readonly ImageService $images) {}

    /** POST multipart: images[]=… */
    public function store(UploadImagesRequest $request, Property $property): JsonResponse
    {
        $created = $this->images->store($property, $request->file('images'));

        return PropertyImageResource::collection($created)->response()->setStatusCode(201);
    }

    public function reorder(ReorderImagesRequest $request, Property $property): AnonymousResourceCollection
    {
        $this->images->reorder($property, $request->validated('order'));

        return PropertyImageResource::collection($property->images()->get());
    }

    public function cover(Property $property, PropertyImage $image): AnonymousResourceCollection
    {
        Gate::authorize('update', $property);
        abort_unless($image->property_id === $property->id, 404);

        $image->makeCover();

        return PropertyImageResource::collection($property->images()->get());
    }

    public function destroy(Property $property, PropertyImage $image): JsonResponse
    {
        Gate::authorize('update', $property);
        abort_unless($image->property_id === $property->id, 404);

        $this->images->delete($image);

        return response()->json(null, 204);
    }
}
