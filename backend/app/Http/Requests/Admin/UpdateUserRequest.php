<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isAdmin();
    }

    public function rules(): array
    {
        return [
            'is_active' => ['sometimes', 'boolean'],
            'role' => ['sometimes', Rule::in(['admin', 'agency', 'owner', 'client'])],
        ];
    }

    public function after(): array
    {
        return [
            function ($validator) {
                if ($this->route('user')->is($this->user()) && $this->has('is_active') && ! $this->boolean('is_active')) {
                    $validator->errors()->add('is_active', 'You cannot deactivate your own account.');
                }
            },
        ];
    }
}
