<?php

namespace App\Http\Controllers\Api\Dashboard;

use App\Enums\ListingStatus;
use App\Enums\ModerationAction;
use App\Enums\ModerationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Property\StorePropertyRequest;
use App\Http\Requests\Property\UpdateListingStatusRequest;
use App\Http\Requests\Property\UpdatePropertyRequest;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use App\Services\AnalyticsService;
use App\Services\ImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class PropertyController extends Controller
{
    public function __construct(
        private readonly AnalyticsService $analytics,
        private readonly ImageService $images,
    ) {}

    /** GET /api/dashboard/properties?moderation=pending&status=available&q=… */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'moderation' => ['nullable', Rule::enum(ModerationStatus::class)],
            'status' => ['nullable', Rule::enum(ListingStatus::class)],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $ids = $this->analytics->managedPropertyIds($request->user());

        $properties = Property::query()
            ->whereIn('id', $ids)
            ->when($request->moderation, fn ($q, $v) => $q->where('moderation_status', $v))
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->q, fn ($q, $term) => $q->where(fn ($w) => $w
                ->where('title', 'like', "%{$term}%")->orWhere('reference', 'like', "%{$term}%")
                ->orWhereRaw('LOWER(CAST(translations AS CHAR)) LIKE ?', ['%'.mb_strtolower($term).'%'])))
            ->with(['city', 'coverImage'])
            ->withCount(['inquiries', 'images', 'favoritedBy'])
            ->latest('updated_at')
            ->paginate(15)
            ->withQueryString();

        return PropertyResource::collection($properties);
    }

    public function store(StorePropertyRequest $request): JsonResponse
    {
        $user = $request->user();

        $property = DB::transaction(function () use ($request, $user) {
            $property = Property::create([
                ...collect($request->validated())->except(['features', 'content_locale'])->all(),
                'user_id' => $user->id,
                'agency_id' => $user->agency_id,
            ]);
            $locale = $this->contentLocale($request);
            $property->translations = collect(Property::TRANSLATABLE_INPUT)
                ->filter(fn ($field) => filled($property->{$field}))
                ->mapWithKeys(fn ($field) => [$field => [$locale => $property->{$field}]])
                ->all();
            $property->save();
            $property->features()->sync($request->input('features', []));
            $property->log(ModerationAction::Submitted, $user);

            return $property;
        });

        return (new PropertyResource($property->load(['city', 'features', 'images'])))
            ->response()->setStatusCode(201);
    }

    public function show(Property $property): PropertyResource
    {
        Gate::authorize('update', $property);

        return new PropertyResource($property->load(['city', 'features', 'images', 'coverImage', 'moderationLogs.actor']));
    }

    /**
     * Editing a sensitive field (price, location, text…) of an approved listing
     * sends it back to the moderation queue.
     */
    public function update(UpdatePropertyRequest $request, Property $property): PropertyResource
    {
        $data = $request->validated();

        DB::transaction(function () use ($property, $data, $request) {
            $property->fill(collect($data)->except(['features', 'content_locale', ...Property::TRANSLATABLE_INPUT])->all());

            $textChanged = false;
            foreach (Property::TRANSLATABLE_INPUT as $field) {
                if (array_key_exists($field, $data)
                    && $property->setTranslation($field, $data[$field], $this->contentLocale($request))
                    && in_array($field, Property::SENSITIVE_FIELDS, true)) {
                    $textChanged = true;
                }
            }

            $needsReview = ($textChanged || $property->isDirty(Property::SENSITIVE_FIELDS))
                && $property->moderation_status !== ModerationStatus::Pending;
            $property->save();

            if (array_key_exists('features', $data)) {
                $property->features()->sync($data['features'] ?? []);
            }

            if ($needsReview && ! $request->user()->isAdmin()) {
                $property->sendBackToModeration($request->user());
            }
        });

        return new PropertyResource($property->fresh(['city', 'features', 'images', 'coverImage']));
    }

    public function updateStatus(UpdateListingStatusRequest $request, Property $property): PropertyResource
    {
        $property->markAs(ListingStatus::from($request->validated('status')));

        return new PropertyResource($property->load(['city', 'coverImage']));
    }

    /** Language of the submitted text: explicit field, else Accept-Language (French by default). */
    private function contentLocale(Request $request): string
    {
        return $request->input('content_locale') ?? $request->getPreferredLanguage(Property::LOCALES);
    }

    public function destroy(Property $property): JsonResponse
    {
        Gate::authorize('delete', $property);

        $property->images->each(fn ($image) => $this->images->delete($image));
        $property->delete();

        return response()->json(null, 204);
    }
}
