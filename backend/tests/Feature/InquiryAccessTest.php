<?php

namespace Tests\Feature;

use App\Models\Agency;
use App\Models\City;
use App\Models\Inquiry;
use App\Models\Property;
use App\Models\User;
use Database\Seeders\ReferenceDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InquiryAccessTest extends TestCase
{
    use RefreshDatabase;

    private Property $listing;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ReferenceDataSeeder::class);

        $owner = User::factory()->role('agency')->create(['phone' => '+212661000001', 'whatsapp' => '+212661000002']);
        Agency::createForOwner($owner, 'Atlas Test');
        $this->listing = Property::create([
            'title' => 'Bright apartment with a terrace', 'description' => str_repeat('A lovely place. ', 5),
            'transaction_type' => 'sale', 'property_type' => 'apartment', 'city_id' => City::query()->value('id'),
            'price' => 1500000, 'surface_area' => 90, 'latitude' => 33.58, 'longitude' => -7.6,
            'user_id' => $owner->id, 'agency_id' => $owner->agency_id,
        ]);
        $this->listing->forceFill(['moderation_status' => 'approved'])->save();
    }

    public function test_guests_cannot_send_any_kind_of_inquiry(): void
    {
        foreach (['form', 'whatsapp', 'phone_reveal'] as $channel) {
            $this->postJson("/api/properties/{$this->listing->id}/inquiries", [
                'channel' => $channel, 'name' => 'Guest Visitor', 'email' => 'guest@example.com', 'message' => 'I would like to visit.',
            ])->assertUnauthorized();
        }

        $this->assertSame(0, Inquiry::count());
    }

    public function test_a_signed_in_user_can_send_one(): void
    {
        $user = User::factory()->role('client')->create();

        $this->actingAs($user)->postJson("/api/properties/{$this->listing->id}/inquiries", [
            'channel' => 'form', 'message' => 'I would like to visit this week.',
        ])->assertCreated();

        $this->assertDatabaseHas('inquiries', ['sender_id' => $user->id, 'email' => $user->email, 'recipient_id' => $this->listing->user_id]);
    }

    public function test_phone_numbers_are_withheld_from_guests(): void
    {
        $url = "/api/properties/{$this->listing->slug}";

        $guest = $this->getJson($url)->assertOk()->assertJsonPath('data.agent.has_phone', true);
        foreach (['data.agent.phone', 'data.agent.whatsapp', 'data.agency.phone', 'data.agency.email'] as $path) {
            $guest->assertJsonMissingPath($path);
        }
        $this->assertStringNotContainsString('+212661', $guest->getContent());

        $this->actingAs(User::factory()->role('client')->create())->getJson($url)
            ->assertJsonPath('data.agent.whatsapp', '+212661000002')
            ->assertJsonPath('data.agency.phone', '+212661000001');
    }
}
