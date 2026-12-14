<?php

namespace App\Enums;

enum InquiryChannel: string
{
    case Form = 'form';
    case WhatsApp = 'whatsapp';
    case PhoneReveal = 'phone_reveal';

    public function label(): string
    {
        return match ($this) {
            self::Form => 'Contact form',
            self::WhatsApp => 'WhatsApp',
            self::PhoneReveal => 'Phone reveal',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
