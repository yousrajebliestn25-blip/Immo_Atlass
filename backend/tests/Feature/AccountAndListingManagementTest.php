<?php

namespace Tests\Feature;

use App\Models\Agency;
use App\Models\City;
use App\Models\Property;
use App\Models\User;
use Database\Seeders\ReferenceDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AccountAndListingManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ReferenceDataSeeder::class);
    }

    private function user(string $role, array $attributes = []): User
    {
        return User::factory()->role($role)->create($attributes)->load('role');
    }

    private function listingData(array $overrides = []): array
    {
        return [
            'title' => 'Bright apartment with a terrace',
            'description' => str_repeat('A lovely place to live. ', 4),
            'transaction_type' => 'sale',
            'property_type' => 'apartment',
            'city_id' => City::query()->value('id'),
            'price' => 1500000,
            'currency' => 'MAD',
            'surface_area' => 90,
            'latitude' => 33.58,
            'longitude' => -7.6,
            ...$overrides,
        ];
    }

    private function listingOf(User $user): Property
    {
        return Property::create([...$this->listingData(), 'user_id' => $user->id, 'agency_id' => $user->agency_id]);
    }

    /* ───────────── 1. Price ───────────── */

    public function test_price_must_be_strictly_positive_on_create_and_update(): void
    {
        $owner = $this->user('owner');
        $listing = $this->listingOf($owner);
        $this->actingAs($owner);

        foreach ([-500, 0, 0.001, '', 'abc', null] as $price) {
            $this->postJson('/api/dashboard/properties', $this->listingData(['price' => $price]))
                ->assertStatus(422)->assertJsonValidationErrors('price');
            $this->patchJson("/api/dashboard/properties/{$listing->id}", ['price' => $price])
                ->assertStatus(422)->assertJsonValidationErrors('price');
        }

        $this->postJson('/api/dashboard/properties', $this->listingData(['price' => 1]))->assertCreated();
        $this->patchJson("/api/dashboard/properties/{$listing->id}", ['price' => 0.5])->assertOk();
    }

    public function test_price_error_follows_the_request_language(): void
    {
        $this->actingAs($this->user('owner'));

        foreach (['fr' => 'strictement supérieur à 0', 'ar' => 'أكبر من 0', 'en' => 'greater than 0'] as $lang => $text) {
            $message = $this->postJson('/api/dashboard/properties', $this->listingData(['price' => -1]), ['Accept-Language' => $lang])
                ->json('errors.price.0');
            $this->assertStringContainsString($text, $message);
        }
    }

    /* ───────────── 2. Profile ───────────── */

    public function test_every_role_can_update_their_profile(): void
    {
        foreach (['client', 'agency', 'owner', 'admin'] as $role) {
            $user = $this->user($role);

            $this->actingAs($user)->putJson('/api/user/profile', [
                'name' => 'Salma Rami', 'phone' => '+212 612-345-678',
                'address' => '12 rue des Orangers', 'city_id' => City::query()->value('id'),
                // Not editable here: must be ignored.
                'email' => 'other@example.com', 'role' => 'admin', 'is_active' => false,
            ])->assertOk()
                ->assertJsonPath('data.phone', '+212612345678')
                ->assertJsonPath('data.address', '12 rue des Orangers')
                ->assertJsonPath('data.role.slug', $role);

            $fresh = $user->fresh();
            $this->assertSame('Salma Rami', $fresh->name);
            $this->assertSame($user->email, $fresh->email);
            $this->assertTrue($fresh->is_active);
        }
    }

    public function test_profile_requires_authentication_and_valid_phone(): void
    {
        $this->putJson('/api/user/profile', ['name' => 'Salma Rami'])->assertUnauthorized();

        $this->actingAs($this->user('client'))
            ->putJson('/api/user/profile', ['name' => 'Salma Rami', 'phone' => '0612'])
            ->assertStatus(422)->assertJsonValidationErrors('phone');
    }

    public function test_password_change_needs_the_current_password_and_keeps_the_session(): void
    {
        $user = $this->user('client', ['password' => 'password']);
        $spa = ['Origin' => 'http://localhost:5173', 'Referer' => 'http://localhost:5173/'];
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'password'], $spa)->assertOk();

        $change = ['name' => 'Salma Rami', 'password' => 'new-secret-1', 'password_confirmation' => 'new-secret-1'];
        $this->putJson('/api/user/profile', $change, $spa)->assertJsonValidationErrors('current_password');
        $this->putJson('/api/user/profile', [...$change, 'current_password' => 'wrong-one'], $spa)->assertJsonValidationErrors('current_password');
        $this->putJson('/api/user/profile', [...$change, 'current_password' => 'password'], $spa)->assertOk();

        $this->assertTrue(Hash::check('new-secret-1', $user->fresh()->password));
        $this->getJson('/api/me', $spa)->assertOk(); // Sanctum must not log the user out
    }

    /* ───────────── 3. Ownership ───────────── */

    public function test_a_user_cannot_touch_someone_elses_listing(): void
    {
        $listing = $this->listingOf($this->user('owner'));

        foreach (['owner', 'agency'] as $role) {
            $this->actingAs($this->user($role));
            $this->getJson("/api/dashboard/properties/{$listing->id}")->assertForbidden();
            $this->patchJson("/api/dashboard/properties/{$listing->id}", ['price' => 2])->assertForbidden();
            $this->patchJson("/api/dashboard/properties/{$listing->id}/status", ['status' => 'sold'])->assertForbidden();
            $this->deleteJson("/api/dashboard/properties/{$listing->id}")->assertForbidden();
        }

        $this->assertNotSoftDeleted($listing);
    }

    /* ───────────── 4. Admin users ───────────── */

    public function test_only_admins_reach_user_management(): void
    {
        $target = $this->user('client');

        foreach (['client', 'owner', 'agency'] as $role) {
            $this->actingAs($this->user($role));
            $this->getJson('/api/admin/users')->assertForbidden();
            $this->postJson('/api/admin/users', [])->assertForbidden();
            $this->putJson("/api/admin/users/{$target->id}", [])->assertForbidden();
            $this->deleteJson("/api/admin/users/{$target->id}")->assertForbidden();
        }
    }

    public function test_admin_creates_edits_and_filters_users(): void
    {
        $this->actingAs($this->user('admin'));

        $id = $this->postJson('/api/admin/users', [
            'name' => 'Nora Idrissi', 'email' => 'NORA@example.com', 'phone' => '+212661000009',
            'password' => 'password123', 'role' => 'agency',
        ])->assertCreated()->assertJsonPath('data.email', 'nora@example.com')->json('data.id');

        $this->assertNotNull(Agency::where('owner_id', $id)->first());
        $this->assertSame([$id], $this->getJson('/api/admin/users?role=agency')->json('data.*.id'));

        $this->postJson('/api/admin/users', ['name' => 'Nora Idrissi', 'email' => 'nora@example.com', 'password' => 'password123', 'role' => 'client'])
            ->assertJsonValidationErrors('email');

        $this->putJson("/api/admin/users/{$id}", ['name' => 'Nora Alami', 'email' => 'nora@example.com', 'phone' => null, 'role' => 'owner'])
            ->assertOk()->assertJsonPath('data.name', 'Nora Alami')->assertJsonPath('data.role.slug', 'owner');
    }

    public function test_admin_cannot_lock_themselves_out(): void
    {
        $admin = $this->user('admin');
        $this->actingAs($admin);

        $this->deleteJson("/api/admin/users/{$admin->id}")->assertStatus(422);
        $this->patchJson("/api/admin/users/{$admin->id}", ['role' => 'client'])->assertJsonValidationErrors('role');
        $this->patchJson("/api/admin/users/{$admin->id}", ['is_active' => false])->assertJsonValidationErrors('is_active');
        $this->patchJson("/api/admin/users/{$admin->id}", ['password' => 'password123'])->assertJsonValidationErrors('password');
        // Re-sending the current role along with other edits is fine.
        $this->putJson("/api/admin/users/{$admin->id}", ['name' => 'Nadia Benjelloun', 'role' => 'admin'])->assertOk();
    }

    public function test_deleting_a_user_takes_listings_offline_and_frees_the_email(): void
    {
        $owner = $this->user('owner', ['email' => 'gone@example.com']);
        $listing = $this->listingOf($owner);
        $this->actingAs($this->user('admin'));

        $this->deleteJson("/api/admin/users/{$owner->id}")->assertNoContent();

        $this->assertSoftDeleted($owner);
        $this->assertSoftDeleted($listing);
        $this->postJson('/api/admin/users', ['name' => 'Salma Rami', 'email' => 'gone@example.com', 'password' => 'password123', 'role' => 'client'])
            ->assertCreated();
    }

    public function test_deleting_an_agency_owner_detaches_the_agents(): void
    {
        $owner = $this->user('agency');
        $agency = Agency::createForOwner($owner, 'Atlas Test');
        $agent = $this->user('agency', ['agency_id' => $agency->id]);
        $listing = $this->listingOf($agent);
        $this->actingAs($this->user('admin'));

        $this->deleteJson("/api/admin/users/{$owner->id}")->assertNoContent();

        $this->assertSoftDeleted($agency);
        $this->assertNull($agent->fresh()->agency_id);
        $this->assertNull($listing->fresh()->agency_id);
        $this->assertNotSoftDeleted($listing);
    }

    public function test_registration_still_creates_an_agency(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Karim Alaoui', 'email' => 'karim@example.com', 'password' => 'password123',
            'password_confirmation' => 'password123', 'account_type' => 'agency', 'agency_name' => 'Atlas Test',
        ], ['Origin' => 'http://localhost:5173'])->assertCreated()->assertJsonPath('data.owned_agency.name', 'Atlas Test');
    }
}
