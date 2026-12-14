<?php

namespace App\Http\Requests\Property;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\File;

class UploadImagesRequest extends FormRequest
{
    public const MAX_IMAGES_PER_LISTING = 20;

    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('property'));
    }

    public function rules(): array
    {
        $remaining = self::MAX_IMAGES_PER_LISTING - $this->route('property')->images()->count();

        return [
            'images' => ['required', 'array', 'min:1', 'max:'.max($remaining, 0)],
            'images.*' => [
                'required',
                File::image()->types(['jpg', 'jpeg', 'png', 'webp'])->max(8 * 1024)
                    ->dimensions(\Illuminate\Validation\Rule::dimensions()->minWidth(800)->minHeight(500)),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'images.max' => 'A listing can have at most '.self::MAX_IMAGES_PER_LISTING.' photos.',
            'images.*.dimensions' => 'Each photo must be at least 800×500 pixels.',
        ];
    }
}
