<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\Concerns\ValidatesAccountFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Registration rules. Mirrored by frontend/src/lib/validation.js: change both together.
 */
class RegisterRequest extends FormRequest
{
    use ValidatesAccountFields;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => $this->nameRules(),
            'email' => [...$this->emailRules(), 'unique:users,email'],
            'phone' => $this->phoneRules(),
            'password' => ['bail', 'required', 'string', 'min:8', 'confirmed'],
            // Admin accounts can never be self-registered.
            'account_type' => ['required', Rule::in(['client', 'owner', 'agency'])],
            'agency_name' => ['required_if:account_type,agency', 'nullable', 'string', 'max:150'],
            'city_id' => ['nullable', 'exists:cities,id'],
        ];
    }
}
