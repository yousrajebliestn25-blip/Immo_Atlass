<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfileAvatarTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    private function signIn(array $attributes = []): User
    {
        $user = User::factory()->role('client')->create($attributes);
        $this->actingAs($user);

        return $user;
    }

    private function upload(?UploadedFile $avatar, array $extra = [], array $headers = [])
    {
        return $this->post('/api/user/profile', ['name' => 'Salma Rami', 'avatar' => $avatar, ...$extra], ['Accept' => 'application/json', ...$headers]);
    }

    public function test_upload_stores_the_photo_and_returns_its_url(): void
    {
        $user = $this->signIn();

        $url = $this->upload(UploadedFile::fake()->image('me.jpg'))->assertOk()->json('data.avatar_url');

        $path = $user->fresh()->avatar_path;
        $this->assertStringStartsWith('avatars/', $path);
        Storage::disk('public')->assertExists($path);
        $this->assertSame(Storage::disk('public')->url($path), $url);
    }

    public function test_replacing_the_photo_deletes_the_old_file(): void
    {
        $user = $this->signIn();
        $this->upload(UploadedFile::fake()->image('one.png'))->assertOk();
        $first = $user->fresh()->avatar_path;

        // _method=PUT spoofing works as well as a plain POST.
        $this->upload(UploadedFile::fake()->image('two.webp'), ['_method' => 'PUT'])->assertOk();

        Storage::disk('public')->assertMissing($first);
        Storage::disk('public')->assertExists($user->fresh()->avatar_path);
    }

    public function test_saving_without_a_photo_keeps_the_current_one(): void
    {
        $user = $this->signIn(['avatar_path' => 'https://example.com/seeded.jpg']);

        $this->upload(null)->assertOk()->assertJsonPath('data.avatar_url', 'https://example.com/seeded.jpg');
        $this->assertSame('https://example.com/seeded.jpg', $user->fresh()->avatar_path);
    }

    public function test_wrong_type_or_oversized_files_are_rejected_in_the_request_language(): void
    {
        $user = $this->signIn();

        $cases = [
            [UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf'), 'fr', 'JPG, PNG ou WebP'],
            [UploadedFile::fake()->image('anim.gif'), 'en', 'JPG, PNG or WebP'],
            [UploadedFile::fake()->image('big.jpg')->size(2049), 'ar', '2 ميغابايت'],
        ];

        foreach ($cases as [$file, $lang, $text]) {
            $message = $this->upload($file, [], ['Accept-Language' => $lang])
                ->assertStatus(422)->assertJsonValidationErrors('avatar')->json('errors.avatar.0');
            $this->assertStringContainsString($text, $message);
        }

        $this->assertNull($user->fresh()->avatar_path);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }
}
