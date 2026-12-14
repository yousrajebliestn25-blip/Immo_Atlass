<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Registration rules. Mirrored by frontend/src/lib/validation.js: change both together.
 */
class RegisterRequest extends FormRequest
{
    /** Latin or Arabic letters, their combining marks (accents, harakat) and spaces. */
    private const NAME_REGEX = '/^(?:(?=\p{L})[\p{Latin}\p{Arabic}]|\p{M}| )+$/Du';

    private const EMAIL_REGEX = '/^[a-z0-9_%+\'-]+(?:\.[a-z0-9_%+\'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/Di';

    private const PHONE_REGEX = '/^\+?[1-9][0-9]{6,14}$/D';

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        // Error messages follow the language the SPA sends in Accept-Language.
        app()->setLocale($this->getPreferredLanguage(['fr', 'ar', 'en']));

        if (is_string($email = $this->input('email'))) {
            $this->merge(['email' => mb_strtolower(trim($email))]);
        }

        if (is_string($phone = $this->input('phone'))) {
            // An empty result becomes null (the field is optional).
            $this->merge(['phone' => preg_replace('/[\s-]+/u', '', $phone) ?: null]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['bail', 'required', 'string', 'regex:'.self::NAME_REGEX, 'min:3', 'max:120'],
            'email' => ['bail', 'required', 'string', 'max:191', 'regex:'.self::EMAIL_REGEX, 'unique:users,email'],
            'phone' => ['bail', 'nullable', 'string', 'regex:'.self::PHONE_REGEX],
            'password' => ['bail', 'required', 'string', 'min:8', 'confirmed'],
            // Admin accounts can never be self-registered.
            'account_type' => ['required', Rule::in(['client', 'owner', 'agency'])],
            'agency_name' => ['required_if:account_type,agency', 'nullable', 'string', 'max:150'],
            'city_id' => ['nullable', 'exists:cities,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => __('register.nameRequired'),
            'name.string' => __('register.nameLetters'),
            'name.regex' => __('register.nameLetters'),
            'name.min' => __('register.nameMin'),
            'name.max' => __('register.nameMax'),
            'email.required' => __('register.emailRequired'),
            'email.string' => __('register.emailInvalid'),
            'email.max' => __('register.emailInvalid'),
            'email.regex' => __('register.emailInvalid'),
            'email.unique' => __('register.emailTaken'),
            'phone.string' => __('register.phoneInvalid'),
            'phone.regex' => __('register.phoneInvalid'),
            'password.required' => __('register.passwordRequired'),
            'password.string' => __('register.passwordMin'),
            'password.min' => __('register.passwordMin'),
            'password.confirmed' => __('register.confirmMismatch'),
            'agency_name.required_if' => __('register.agencyRequired'),
            'agency_name.max' => __('register.agencyMax'),
        ];
    }
}
