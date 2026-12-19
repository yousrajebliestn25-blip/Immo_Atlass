<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;

class ProfileController extends Controller
{
    /** PUT /api/user/profile, or POST with multipart/form-data when a photo is attached. */
    public function update(UpdateProfileRequest $request): UserResource
    {
        $user = $request->user();
        $data = collect($request->validated())->except(['password', 'current_password', 'avatar'])->all();

        // WhatsApp follows the phone number unless it was deliberately set to something else.
        if (array_key_exists('phone', $data) && (! $user->whatsapp || $user->whatsapp === $user->phone)) {
            $data['whatsapp'] = $data['phone'];
        }

        $user->fill($data);

        if ($request->filled('password')) {
            $user->password = $request->validated('password'); // hashed by the model cast
        }

        $oldAvatar = $user->avatar_path;
        if ($request->hasFile('avatar')) {
            // Random file name, so the URL changes and browsers never show a stale photo.
            $user->avatar_path = $request->file('avatar')->store(User::AVATAR_DIR, 'public');
        }

        $user->save();

        // Only after the new path is saved, so a failed update never loses the current photo.
        if ($user->avatar_path !== $oldAvatar) {
            User::deleteAvatarFile($oldAvatar);
        }

        if ($request->filled('password')) {
            $user->endOtherSessions($request->hasSession() ? $request->session()->getId() : null);
        }

        return new UserResource($user->load('agency', 'ownedAgency'));
    }
}
