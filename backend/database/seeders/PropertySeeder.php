<?php

namespace Database\Seeders;

use App\Enums\ModerationAction;
use App\Models\City;
use App\Models\Feature;
use App\Models\Property;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class PropertySeeder extends Seeder
{
    public function run(): void
    {
        $data = DatabaseSeeder::data();
        $cities = City::pluck('id', 'slug');
        $features = Feature::pluck('id', 'slug');
        $users = User::whereIn('email', collect($data['properties'])->pluck('lister')->unique())->get()->keyBy('email');
        $admin = User::where('email', 'admin@immo.ma')->first();

        foreach ($data['properties'] as $p) {
            $lister = $users[$p['lister']];
            $createdAt = now()->subDays($p['days_ago'])->subHours(random_int(0, 20));

            $property = new Property([
                'user_id' => $lister->id,
                'agency_id' => $lister->agency_id,
                'city_id' => $cities[$p['city']],
                ...array_map(fn ($text) => $text['fr'], collect($p)->only(Property::TRANSLATABLE_INPUT)->all()),
                'translations' => collect($p)->only([...Property::TRANSLATABLE_INPUT, 'rejection_reason'])->filter()->all(),
                ...collect($p)->only([
                    'transaction_type', 'property_type', 'price', 'currency',
                    'rent_period', 'surface_area', 'land_area', 'bedrooms', 'bathrooms', 'floor',
                    'year_built', 'parking_spaces', 'is_furnished', 'latitude', 'longitude', 'status', 'is_featured',
                ])->all(),
            ]);

            $approved = $p['moderation_status'] === 'approved';
            $property->forceFill([
                'reference' => $p['reference'],
                'slug' => Str::slug($p['title']['fr']),
                'moderation_status' => $p['moderation_status'],
                'rejection_reason' => $p['rejection_reason']['fr'] ?? null,
                'reviewed_by' => $p['moderation_status'] !== 'pending' ? $admin->id : null,
                'reviewed_at' => $p['moderation_status'] !== 'pending' ? $createdAt->copy()->addHours(5) : null,
                'published_at' => $approved ? $createdAt->copy()->addHours(5) : null,
                'views_count' => $approved ? $p['views_count'] : 0,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ])->save();

            $property->features()->sync($features->only($p['features'])->values());

            foreach ($p['images'] as $i => $url) {
                $property->images()->create([
                    'disk' => 'external',
                    'path' => $url,
                    'alt_text' => $p['title']['fr'].' — photo '.($i + 1),
                    'width' => 1600,
                    'height' => 1067,
                    'sort_order' => $i,
                    'is_cover' => $i === 0,
                ]);
            }

            $property->moderationLogs()->create(['actor_id' => $lister->id, 'action' => ModerationAction::Submitted, 'created_at' => $createdAt]);
            if ($p['moderation_status'] !== 'pending') {
                $property->moderationLogs()->create([
                    'actor_id' => $admin->id,
                    'action' => $approved ? ModerationAction::Approved : ModerationAction::Rejected,
                    'note' => $p['rejection_reason']['fr'] ?? null,
                    'translations' => $p['rejection_reason'] ? ['note' => $p['rejection_reason']] : null,
                    'created_at' => $createdAt->copy()->addHours(5),
                ]);
            }
        }
    }
}
