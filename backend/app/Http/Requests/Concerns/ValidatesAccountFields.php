<?php

namespace App\Http\Requests\Concerns;

/**
 * Identity-field rules shared by registration, "My account" and admin user management.
 * Mirrored by frontend/src/lib/validation.js: change both together.
 */
trait ValidatesAccountFields
{
    /** Latin or Arabic letters, their combining marks (accents, harakat) and spaces. */
    public const NAME_REGEX = '/^(?:(?=\p{L})[\p{Latin}\p{Arabic}]|\p{M}| )+$/Du';

    public const EMAIL_REGEX = '/^[a-z0-9_%+\'-]+(?:\.[a-z0-9_%+\'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/Di';

    public const PHONE_REGEX = '/^\+?[1-9][0-9]{6,14}$/D';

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

    protected function nameRules(): array
    {
        return ['bail', 'required', 'string', 'regex:'.self::NAME_REGEX, 'min:3', 'max:120'];
    }

    protected function emailRules(): array
    {
        return ['bail', 'required', 'string', 'max:191', 'regex:'.self::EMAIL_REGEX];
    }

    protected function phoneRules(): array
    {
        return ['bail', 'nullable', 'string', 'regex:'.self::PHONE_REGEX];
    }

    public function messages(): array
    {
        return $this->accountMessages();
    }

    protected function accountMessages(): array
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
