<?php

namespace Tests\Feature;

use App\Enums\PostType;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PostTest extends TestCase
{
    use RefreshDatabase;

    /** @param  array<string, mixed>  $attributes */
    private function makePost(string $title, array $attributes = []): Post
    {
        return Post::create(['type' => PostType::News, 'title' => $title, 'body' => 'Text', 'published_at' => now()->subHour(), ...$attributes]);
    }

    public function test_api_and_kiosk_show_only_current_posts_pinned_first()
    {
        $this->travelTo('2026-12-28 10:00:00');
        $event = ['type' => PostType::Event];
        $this->makePost('News');
        $this->makePost('Pinned', ['type' => PostType::Announcement, 'is_pinned' => true, 'published_at' => now()->subWeek()]);
        $this->makePost('Scheduled', ['published_at' => now()->addMinute()]);
        $this->makePost('Expired', ['expires_at' => now()]);
        $this->makePost('Event earlier today, no end', [...$event, 'starts_at' => '2026-12-28 08:00', 'published_at' => now()->subHours(2)]);
        $this->makePost('Event still running', [...$event, 'starts_at' => '2026-12-27 08:00', 'ends_at' => '2026-12-28 10:01', 'published_at' => now()->subHours(3)]);
        $this->makePost('Event over', [...$event, 'starts_at' => '2026-12-28 08:00', 'ends_at' => '2026-12-28 09:00']);
        $this->makePost('Event yesterday, no end', [...$event, 'starts_at' => '2026-12-27 08:00']);

        $expected = ['Pinned', 'News', 'Event earlier today, no end', 'Event still running'];
        $this->assertSame($expected, $this->getJson(route('api.posts'))->assertOk()->json('data.*.title'));
        $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->component('kiosk')->has('posts', 4));

        $this->assertCount(2, $this->getJson(route('api.posts', ['type' => 'event']))->json('data'));
        $this->getJson(route('api.posts', ['type' => 'nope']))->assertUnprocessable();
    }

    public function test_the_api_is_closed_to_devices_that_are_not_allowed()
    {
        $this->withServerVariables(['REMOTE_ADDR' => '10.9.9.9'])->getJson(route('api.posts'))->assertForbidden();
    }

    public function test_only_mis_and_hr_manage_posts()
    {
        $this->get(route('posts.index'))->assertRedirect(route('login'));

        foreach (['mis' => true, 'hr' => true, 'msu' => false, 'device' => false] as $role => $allowed) {
            $this->actingAs(User::factory()->create(['role' => UserRole::from($role)]));
            $this->get(route('posts.index'))->assertStatus($allowed ? 200 : 403);
            $this->post(route('posts.store'), [])->assertStatus($allowed ? 302 : 403);
        }
    }

    public function test_a_post_can_be_added_changed_and_deleted_with_its_picture()
    {
        Storage::fake('local');
        $this->actingAs(User::factory()->create());
        $input = ['type' => 'event', 'title' => 'Meeting', 'body' => 'Text', 'starts_at' => '2027-01-05T09:00', 'location' => 'Hall'];

        $this->post(route('posts.store'), [...$input, 'starts_at' => ''])->assertSessionHasErrors('starts_at');
        $this->post(route('posts.store'), [...$input, 'ends_at' => '2027-01-05T08:00'])->assertSessionHasErrors('ends_at');
        $this->post(route('posts.store'), [...$input, 'image' => UploadedFile::fake()->create('evil.svg', 5, 'image/svg+xml')])->assertSessionHasErrors('image');

        $this->post(route('posts.store'), [...$input, 'is_pinned' => '1', 'image' => UploadedFile::fake()->image('a.jpg')])->assertSessionHasNoErrors();
        $post = Post::sole();
        $first = $post->image;
        $this->assertTrue($post->is_pinned);
        $this->get(route('posts.image', $post))->assertOk();

        // Changed to news: event fields go away, the picture is replaced and the old file removed.
        $this->put(route('posts.update', $post), [...$input, 'type' => 'news', 'image' => UploadedFile::fake()->image('b.jpg')])->assertSessionHasNoErrors();
        $post->refresh();
        $this->assertSame([PostType::News, null, null, false], [$post->type, $post->starts_at, $post->location, $post->is_pinned]);
        $this->assertSame([$post->image], Storage::disk('local')->allFiles('posts'));
        $this->assertNotSame($first, $post->image);

        // Saving without a new picture keeps the current one.
        $this->put(route('posts.update', $post), [...$input, 'type' => 'news']);
        $this->assertSame($post->image, $post->fresh()->image);

        $this->delete(route('posts.destroy', $post))->assertRedirect();
        $this->assertSame([], Storage::disk('local')->allFiles('posts'));
        $this->assertSame(['Added event', 'Updated news', 'Updated news', 'Deleted news'], ActivityLog::orderBy('id')->pluck('action')->all());
    }

    public function test_the_picture_of_a_scheduled_post_is_not_public()
    {
        Storage::fake('local');
        Storage::disk('local')->put('posts/a.jpg', 'x');
        $post = $this->makePost('Later', ['image' => 'posts/a.jpg', 'published_at' => now()->addDay()]);

        $this->get(route('posts.image', $post))->assertNotFound();
        $this->actingAs(User::factory()->create())->get(route('posts.image', $post))->assertOk();
    }
}
