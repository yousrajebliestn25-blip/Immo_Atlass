<?php

namespace App\Enums;

enum ModerationAction: string
{
    case Submitted = 'submitted';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Resubmitted = 'resubmitted';
    case Unpublished = 'unpublished';

    public function label(): string
    {
        return match ($this) {
            self::Submitted => 'Submitted',
            self::Approved => 'Approved',
            self::Rejected => 'Rejected',
            self::Resubmitted => 'Resubmitted',
            self::Unpublished => 'Unpublished',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
