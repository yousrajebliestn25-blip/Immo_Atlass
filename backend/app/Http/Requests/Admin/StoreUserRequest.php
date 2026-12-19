<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoleSlug;
use App\Http\Requests\Concerns\ValidatesAccountFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreUserRequest extends FormRequest
{
    use ValidatesAccountFields;

    public function authorize(): bool
    {
        return $this->user()->isAdmin();
    }

    public function rules(): array
    {
        return [
            'name' => $this->nameRules(),
            'email' => [...$this->emailRules(), 'unique:users,email'],
            'phone' => $this->phoneRules(),
            'password' => ['bail', 'required', 'string', 'min:8'],
            'role' => ['required', Rule::in(RoleSlug::values())],
            // Optional: an agency account without a name gets an agency named after the user.
            'agency_name' => ['nullable', 'string', 'max:150'],
        ];
    }
}
