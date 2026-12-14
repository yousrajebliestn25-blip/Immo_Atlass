<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\Feature;
use App\Models\Role;
use Illuminate\Database\Seeder;

class ReferenceDataSeeder extends Seeder
{
    public function run(): void
    {
        $data = DatabaseSeeder::data();

        foreach ($data['roles'] as $role) {
            Role::updateOrCreate(['slug' => $role['slug']], $role);
        }

        foreach ($data['cities'] as $city) {
            City::updateOrCreate(['slug' => $city['slug']], [
                ...$city,
                'name' => $city['name']['fr'],
                'region' => $city['region']['fr'],
                'translations' => ['name' => $city['name'], 'region' => $city['region']],
            ]);
        }

        foreach ($data['features'] as $feature) {
            Feature::updateOrCreate(['slug' => $feature['slug']], [
                ...$feature,
                'name' => $feature['name']['fr'],
                'translations' => ['name' => $feature['name']],
            ]);
        }
    }
}
