<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoleSlug;
use App\Http\Requests\Concerns\ValidatesAccountFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    use ValidatesAccountFields;

    public function authorize(): bool
    {
        return $this->user()->isAdmin();
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', ...$this->nameRules()],
            'email' => ['sometimes', ...$this->emailRules(), Rule::unique('users', 'email')->ignore($this->route('user'))],
            'phone' => ['sometimes', ...$this->phoneRules()],
            'password' => ['bail', 'nullable', 'string', 'min:8'],
            'role' => ['sometimes', Rule::in(RoleSlug::values())],
            'is_active' => ['sometimes', 'boolean'],
            'agency_name' => ['nullable', 'string', 'max:150'],
        ];
    }

    /** An admin can never lock themselves out of their own account. */
    public function after(): array
    {
        return [
            function ($validator) {
                $user = $this->route('user');
                if (! $user->is($this->user())) {
                    return;
                }
                if ($this->has('is_active') && ! $this->boolean('is_active')) {
                    $validator->errors()->add('is_active', __('account.selfDeactivate'));
                }
                if ($this->has('role') && $this->input('role') !== $user->role->slug) {
                    $validator->errors()->add('role', __('account.selfRole'));
                }
                // Own password changes go through "My account", which asks for the current one.
                if ($this->filled('password')) {
                    $validator->errors()->add('password', __('account.selfPassword'));
                }
            },
        ];
    }
}
