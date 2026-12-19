<?php

namespace App\Http\Requests\Profile;

use App\Http\Requests\Concerns\ValidatesAccountFields;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Hash;

/** PUT|POST /api/user/profile — a user editing their own account. Email and role are not editable here. */
class UpdateProfileRequest extends FormRequest
{
    use ValidatesAccountFields;

    public const AVATAR_MAX_KB = 2048;

    public function authorize(): bool
    {
        return true; // the route is behind auth:sanctum and only ever touches $request->user()
    }

    public function rules(): array
    {
        return [
            'name' => $this->nameRules(),
            'avatar' => ['bail', 'nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:'.self::AVATAR_MAX_KB],
            'phone' => ['sometimes', ...$this->phoneRules()],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            // Changing the password requires proving knowledge of the current one.
            'password' => ['bail', 'nullable', 'string', 'min:8', 'confirmed'],
            'current_password' => ['bail', 'required_with:password', 'nullable', 'string', function (string $attribute, mixed $value, Closure $fail) {
                if (filled($this->input('password')) && ! Hash::check($value, $this->user()->password)) {
                    $fail(__('account.currentPasswordWrong'));
                }
            }],
        ];
    }

    public function messages(): array
    {
        return [
            ...$this->accountMessages(),
            'current_password.required_with' => __('account.currentPasswordRequired'),
            'address.max' => __('account.addressMax'),
            'avatar.image' => __('account.avatarType'),
            'avatar.mimes' => __('account.avatarType'),
            'avatar.max' => __('account.avatarSize'),
            // PHP itself refused the file (larger than upload_max_filesize).
            'avatar.uploaded' => __('account.avatarSize'),
        ];
    }
}
