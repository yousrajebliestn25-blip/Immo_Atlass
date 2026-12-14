<?php

namespace App\Http\Controllers\Api\Dashboard;

use App\Enums\InquiryStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateInquiryRequest;
use App\Http\Resources\InquiryResource;
use App\Models\Inquiry;
use App\Services\AnalyticsService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class InquiryController extends Controller
{
    public function __construct(private readonly AnalyticsService $analytics) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'status' => ['nullable', Rule::enum(InquiryStatus::class)],
            'property_id' => ['nullable', 'integer'],
        ]);

        $ids = $this->analytics->managedPropertyIds($request->user());

        $inquiries = Inquiry::query()
            ->whereIn('property_id', $ids)
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->property_id, fn ($q, $v) => $q->where('property_id', $v))
            ->with('property.coverImage')
            ->latest()
            ->paginate(20)
            ->withQueryString();

        return InquiryResource::collection($inquiries);
    }

    public function update(UpdateInquiryRequest $request, Inquiry $inquiry): InquiryResource
    {
        if ($request->has('status')) {
            $inquiry->updateStatus(InquiryStatus::from($request->validated('status')));
        }

        if ($request->boolean('is_read')) {
            $inquiry->markAsRead();
        } elseif ($request->has('is_read')) {
            $inquiry->forceFill(['read_at' => null])->save();
        }

        return new InquiryResource($inquiry->load('property.coverImage'));
    }
}
