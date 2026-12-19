<?php

namespace App\Http\Requests\Property;

use App\Enums\ListingStatus;
use App\Enums\PropertyType;
use App\Enums\TransactionType;
use App\Models\Property;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePropertyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Property::class);
    }

    protected function prepareForValidation(): void
    {
        app()->setLocale($this->getPreferredLanguage(Property::LOCALES));

        if (is_string($this->input('features'))) {
            $this->merge(['features' => json_decode($this->input('features'), true) ?: []]);
        }
    }

    public function rules(): array
    {
        $isRent = $this->input('transaction_type') === TransactionType::Rent->value;

        return [
            'title' => ['required', 'string', 'min:10', 'max:160'],
            'description' => ['required', 'string', 'min:50', 'max:5000'],
            'transaction_type' => ['required', Rule::enum(TransactionType::class)],
            'property_type' => ['required', Rule::enum(PropertyType::class)],
            'city_id' => ['required', 'exists:cities,id'],
            // Strictly positive; min/decimal stop values that would round to 0.00 in DECIMAL(14,2).
            'price' => ['bail', 'required', 'numeric', 'gt:0', 'min:0.01', 'decimal:0,2', 'max:999999999999'],
            'currency' => ['required', Rule::in(['MAD'])],
            'rent_period' => [Rule::requiredIf($isRent), 'nullable', Rule::in(['month', 'week', 'day'])],
            'surface_area' => ['required', 'numeric', 'min:5', 'max:100000'],
            'land_area' => ['nullable', 'numeric', 'min:10', 'max:10000000'],
            'bedrooms' => ['nullable', 'integer', 'min:0', 'max:50'],
            'bathrooms' => ['nullable', 'integer', 'min:0', 'max:50'],
            'floor' => ['nullable', 'integer', 'min:-3', 'max:200'],
            'year_built' => ['nullable', 'integer', 'min:1500', 'max:'.(now()->year + 5)],
            'parking_spaces' => ['nullable', 'integer', 'min:0', 'max:50'],
            'is_furnished' => ['boolean'],
            'address' => ['nullable', 'string', 'max:255'],
            'neighborhood' => ['nullable', 'string', 'max:120'],
            'latitude' => ['required', 'numeric', 'between:20.7,36'],
            'longitude' => ['required', 'numeric', 'between:-17.2,-0.9'],
            'status' => ['sometimes', Rule::enum(ListingStatus::class)],
            'features' => ['nullable', 'array'],
            'features.*' => ['integer', 'exists:features,id'],
            'content_locale' => ['sometimes', Rule::in(Property::LOCALES)],
        ];
    }

    public function messages(): array
    {
        return [
            'price.required' => __('account.priceRequired'),
            'price.numeric' => __('account.pricePositive'),
            'price.gt' => __('account.pricePositive'),
            'price.min' => __('account.pricePositive'),
            'price.decimal' => __('account.priceDecimals'),
            'price.max' => __('account.priceTooHigh'),
        ];
    }

    public function attributes(): array
    {
        return [
            'city_id' => 'city',
            'surface_area' => 'living area',
            'land_area' => 'land area',
        ];
    }
}
