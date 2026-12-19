<?php

namespace App\Http\Requests\Property;

use App\Enums\ListingStatus;
use App\Enums\PropertyType;
use App\Enums\TransactionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SearchPropertiesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        // Accept comma-separated lists from query strings: ?type=villa,apartment
        foreach (['type', 'features'] as $key) {
            if (is_string($this->input($key))) {
                $this->merge([$key => array_filter(explode(',', $this->input($key)))]);
            }
        }
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:100'],
            'city' => ['nullable', 'string', 'exists:cities,slug'],
            'transaction' => ['nullable', Rule::enum(TransactionType::class)],
            'type' => ['nullable', 'array'],
            'type.*' => [Rule::enum(PropertyType::class)],
            'status' => ['nullable', Rule::enum(ListingStatus::class)],
            'min_price' => ['nullable', 'numeric', 'min:0'],
            'max_price' => ['nullable', 'numeric', 'min:0', 'gte:min_price'],
            'min_area' => ['nullable', 'numeric', 'min:0'],
            'max_area' => ['nullable', 'numeric', 'min:0'],
            'bedrooms' => ['nullable', 'integer', 'min:0', 'max:20'],
            'bathrooms' => ['nullable', 'integer', 'min:0', 'max:20'],
            'furnished' => ['nullable', 'boolean'],
            'features' => ['nullable', 'array'],
            'features.*' => ['string', 'exists:features,slug'],
            'featured' => ['nullable', 'boolean'],
            'bbox' => ['nullable', 'string', 'regex:/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/'],
            'sort' => ['nullable', Rule::in(['newest', 'price_asc', 'price_desc', 'area_desc', 'popular'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:48'],
        ];
    }

    public function filters(): array
    {
        return collect($this->validated())
            ->except(['sort', 'per_page', 'featured'])
            ->filter(fn ($v) => $v !== null && $v !== '' && $v !== [])
            ->all();
    }
}
