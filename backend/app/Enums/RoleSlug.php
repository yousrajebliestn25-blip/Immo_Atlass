<?php

namespace App\Enums;

enum RoleSlug: string
{
    case Admin = 'admin';
    case Agency = 'agency';
    case Owner = 'owner';
    case Client = 'client';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Administrator',
            self::Agency => 'Agency',
            self::Owner => 'Owner',
            self::Client => 'Client',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
