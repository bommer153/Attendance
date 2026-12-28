<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfileUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_username_is_lowercased_so_the_user_can_still_log_in()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get(route('profile.edit'))->assertOk();
        $this->patch(route('profile.update'), ['name' => 'Test User', 'username' => 'Test_User'])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile.edit'));
        $this->assertSame('test_user', $user->refresh()->username);

        $this->post(route('logout'));
        $this->post(route('login.store'), ['username' => 'Test_User', 'password' => 'password']);
        $this->assertAuthenticatedAs($user);
    }

    public function test_username_must_be_unique_regardless_of_case()
    {
        User::factory()->create(['username' => 'taken']);

        $this->actingAs(User::factory()->create())
            ->patch(route('profile.update'), ['name' => 'Test User', 'username' => 'Taken'])
            ->assertSessionHasErrors('username');
    }
}
