<?php

namespace App\Http\Requests;

use App\Enums\InquiryStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateInquiryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('inquiry'));
    }

    public function rules(): array
    {
        return [
            'status' => ['sometimes', Rule::enum(InquiryStatus::class)],
            'is_read' => ['sometimes', 'boolean'],
        ];
    }
}
