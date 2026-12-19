<?php

namespace App\Policies;

use App\Models\Inquiry;
use App\Models\User;

class InquiryPolicy
{
    public function view(User $user, Inquiry $inquiry): bool
    {
        return $this->ownsLead($user, $inquiry);
    }

    public function update(User $user, Inquiry $inquiry): bool
    {
        return $this->ownsLead($user, $inquiry);
    }

    private function ownsLead(User $user, Inquiry $inquiry): bool
    {
        if ($user->isAdmin() || $inquiry->recipient_id === $user->id) {
            return true;
        }

        // Agency owners see the leads of their agents.
        $agencyId = $user->ownedAgency?->id;

        return $agencyId !== null && $inquiry->property?->agency_id === $agencyId;
    }
}
