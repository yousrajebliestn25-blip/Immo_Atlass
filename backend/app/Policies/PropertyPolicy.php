<?php

namespace App\Policies;

use App\Models\Property;
use App\Models\User;

class PropertyPolicy
{
    /** Public visitors can see approved listings; owners and admins can also see their unapproved ones. */
    public function view(?User $user, Property $property): bool
    {
        return $property->isPublic() || ($user && $user->canManage($property));
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->canPublish();
    }

    public function update(User $user, Property $property): bool
    {
        return $user->canManage($property);
    }

    public function delete(User $user, Property $property): bool
    {
        return $user->canManage($property);
    }

    public function moderate(User $user): bool
    {
        return $user->isAdmin();
    }
}
