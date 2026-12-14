<?php

namespace App\Http\Requests;

use App\Enums\InquiryChannel;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreInquiryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->route('property')->isPublic();
    }

    protected function prepareForValidation(): void
    {
        if ($user = $this->user()) {
            $this->mergeIfMissing([
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:191'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^\+?[0-9\s\-]{8,20}$/'],
            'message' => ['required_if:channel,form', 'nullable', 'string', 'min:10', 'max:2000'],
            'channel' => ['required', Rule::enum(InquiryChannel::class)],
            // Honeypot: real users never fill this hidden field.
            'website' => ['prohibited'],
        ];
    }
}
