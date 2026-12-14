<?php

namespace Database\Seeders;

use App\Models\Agency;
use App\Models\City;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserAndAgencySeeder extends Seeder
{
    public function run(): void
    {
        $data = DatabaseSeeder::data();
        $password = Hash::make('password');
        $roles = Role::pluck('id', 'slug');

        // 1. Users
        $users = collect($data['users'])->mapWithKeys(function (array $u) use ($password, $roles) {
            $user = User::updateOrCreate(['email' => $u['email']], [
                'role_id' => $roles[$u['role']],
                'name' => $u['name'],
                'phone' => $u['phone'] ?? null,
                'whatsapp' => $u['whatsapp'] ?? null,
                'avatar_path' => $u['avatar'] ?? null,
                'password' => $password,
                'is_active' => true,
            ]);
            $user->forceFill(['email_verified_at' => now()->subMonths(6)])->save();

            return [$u['email'] => $user];
        });

        // 2. Agencies, owned by the user flagged owns_agency
        foreach ($data['agencies'] as $a) {
            $owner = collect($data['users'])->first(fn ($u) => ($u['agency'] ?? null) === $a['slug'] && ($u['owns_agency'] ?? false));

            $agency = Agency::updateOrCreate(['slug' => $a['slug']], [
                'owner_id' => $users[$owner['email']]->id,
                'city_id' => City::where('slug', $a['city'])->value('id'),
                'name' => $a['name'],
                'registration_number' => $a['registration_number'],
                'description' => $a['description']['fr'],
                'logo_path' => $a['logo'],
                'phone' => $a['phone'],
                'email' => $a['email'],
                'website' => $a['website'],
                'address' => $a['address']['fr'],
                'translations' => ['description' => $a['description'], 'address' => $a['address']],
                'is_verified' => $a['is_verified'],
                'verified_at' => $a['is_verified'] ? now()->subMonths(3) : null,
            ]);

            // 3. Attach agents (including the owner) to their agency
            foreach ($data['users'] as $u) {
                if (($u['agency'] ?? null) === $a['slug']) {
                    $users[$u['email']]->update(['agency_id' => $agency->id]);
                }
            }
        }

        // 4. A few extra clients so the admin user table feels real
        User::factory()->count(12)->role('client')->create();
    }
}
