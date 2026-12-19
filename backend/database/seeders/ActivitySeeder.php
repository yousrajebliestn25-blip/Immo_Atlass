<?php

namespace Database\Seeders;

use App\Models\Inquiry;
use App\Models\Property;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Favorites, leads and 30 days of view statistics so dashboards are not empty.
 */
class ActivitySeeder extends Seeder
{
    public function run(): void
    {
        $published = Property::published()->get();
        $clients = User::whereRelation('role', 'slug', 'client')->get();
        $statuses = ['new', 'new', 'contacted', 'qualified', 'closed'];

        // Favorites: each client likes 2–6 listings
        foreach ($clients as $client) {
            $client->favorites()->syncWithoutDetaching(
                $published->random(min($published->count(), random_int(2, 6)))
                    ->mapWithKeys(fn ($p) => [$p->id => ['created_at' => now()->subDays(random_int(0, 20))]])
                    ->all()
            );
        }

        // Inquiries: 0–4 leads per listing
        foreach ($published as $index => $property) {
            for ($i = 0, $n = random_int(0, 4); $i < $n; $i++) {
                $leads = DatabaseSeeder::data()['leads'];
                ['name' => $name, 'email' => $email, 'phone' => $phone, 'message' => $message] = $leads[($index + $i) % count($leads)];
                $created = now()->subDays(random_int(0, 28))->subMinutes(random_int(0, 1400));
                $status = $statuses[array_rand($statuses)];

                Inquiry::create([
                    'property_id' => $property->id,
                    'sender_id' => $clients->firstWhere('email', $email)?->id,
                    'recipient_id' => $property->user_id,
                    'name' => $name,
                    'email' => $email,
                    'phone' => $phone,
                    'message' => $message['fr'],
                    'translations' => ['message' => $message],
                    'channel' => $phone === null ? 'whatsapp' : 'form',
                    'status' => $status,
                    'read_at' => $status === 'new' ? null : $created->copy()->addHours(2),
                    'ip_address' => '41.140.'.random_int(1, 254).'.'.random_int(1, 254),
                ])->forceFill(['created_at' => $created, 'updated_at' => $created])->save();
            }
        }

        // 30 days of daily views, trending upward with weekend peaks
        $rows = [];
        foreach ($published as $property) {
            $base = max(3, intdiv($property->views_count, 45));
            for ($d = 29; $d >= 0; $d--) {
                $date = now()->subDays($d);
                $weekend = $date->isWeekend() ? 1.4 : 1.0;
                $trend = 1 + (29 - $d) / 60;
                $rows[] = [
                    'property_id' => $property->id,
                    'viewed_on' => $date->toDateString(),
                    'views' => (int) round($base * $weekend * $trend * (0.7 + mt_rand() / mt_getrandmax() * 0.6)),
                ];
            }
        }
        foreach (array_chunk($rows, 500) as $chunk) {
            DB::table('property_views')->insert($chunk);
        }
    }
}
