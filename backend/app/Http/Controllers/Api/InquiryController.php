<?php

namespace App\Http\Controllers\Api;

use App\Enums\InquiryChannel;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreInquiryRequest;
use App\Models\Property;
use App\Notifications\NewInquiryReceived;
use Illuminate\Http\JsonResponse;

class InquiryController extends Controller
{
    private const AUTO_MESSAGES = [
        'whatsapp' => ['fr' => 'Contact établi via WhatsApp.', 'ar' => 'تم التواصل عبر واتساب.', 'en' => 'Contacted via WhatsApp.'],
        'phone' => ['fr' => 'Numéro de téléphone consulté.', 'ar' => 'تم الاطلاع على رقم الهاتف.', 'en' => 'Revealed phone number.'],
    ];

    /** POST /api/properties/{property}/inquiries (auth:sanctum, throttled) */
    public function store(StoreInquiryRequest $request, Property $property): JsonResponse
    {
        $data = $request->validated();
        $channel = InquiryChannel::from($data['channel']);

        $inquiry = $property->inquiries()->create([
            'sender_id' => $request->user()->id,
            'recipient_id' => $property->user_id,
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'message' => $data['message'] ?? match ($channel) {
                InquiryChannel::WhatsApp => self::AUTO_MESSAGES['whatsapp']['fr'],
                InquiryChannel::PhoneReveal => self::AUTO_MESSAGES['phone']['fr'],
                default => '',
            },
            'translations' => isset($data['message']) ? null : match ($channel) {
                InquiryChannel::WhatsApp => ['message' => self::AUTO_MESSAGES['whatsapp']],
                InquiryChannel::PhoneReveal => ['message' => self::AUTO_MESSAGES['phone']],
                default => null,
            },
            'channel' => $channel,
            'ip_address' => $request->ip(),
        ]);

        if ($channel === InquiryChannel::Form) {
            $property->owner->notify(new NewInquiryReceived($inquiry->setRelation('property', $property)));
        }

        return response()->json([
            'message' => 'Your message has been sent. The agent will contact you shortly.',
            'data' => ['id' => $inquiry->id],
        ], 201);
    }
}
