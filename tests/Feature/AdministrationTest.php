<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\AllowedIp;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdministrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_page_opens_for_mis_and_guests_are_sent_to_login()
    {
        $employee = Employee::factory()->create();
        $employee->devices()->create(['name' => 'Phone', 'mac_address' => 'AA:BB']);
        $pages = ['attendance.index', 'employees.index', 'devices.index', 'qr-codes.index', 'users.index', 'allowed-ips.index', 'logs.index', 'posts.index'];

        $this->get('/register')->assertNotFound();
        foreach ($pages as $page) {
            $this->get(route($page))->assertRedirect(route('login'));
        }

        $this->actingAs(User::factory()->create());
        foreach ($pages as $page) {
            $this->get(route($page))->assertOk();
        }
        $this->get(route('employees.show', $employee))->assertOk();
    }

    public function test_employee_can_be_added_found_by_scan_and_updated()
    {
        $this->actingAs(User::factory()->create(['role' => UserRole::Hr]));
        $input = ['first_name' => 'Juan', 'last_name' => 'Dela Cruz', 'employment_type' => 'part_time', 'department' => 'CICT'];

        $this->post(route('employees.store'), [...$input, 'qr_code' => '1234567']);
        $employee = Employee::sole();
        $this->post(route('employees.store'), [...$input, 'qr_code' => '1234567'])->assertSessionHasErrors('qr_code');

        $this->get(route('employees.index', ['search' => '1234567']))->assertRedirect(route('employees.show', $employee));
        $this->get(route('employees.index', ['search' => 'juan cruz']))->assertInertia(fn (Assert $page) => $page->has('employees.data', 1));

        $this->put(route('employees.update', $employee), [...$input, 'department' => 'CAS'])->assertSessionHasNoErrors();
        $this->assertSame(['before' => ['department' => 'CICT'], 'after' => ['department' => 'CAS']], ActivityLog::latest('id')->firstOrFail()->details);
    }

    public function test_replacing_a_photo_removes_the_old_file()
    {
        Storage::fake('local');
        $employee = Employee::factory()->create();
        $this->actingAs(User::factory()->create());

        $this->post(route('employees.photo.update', $employee), ['photo' => UploadedFile::fake()->image('a.jpg')]);
        $this->post(route('employees.photo.update', $employee), ['photo' => UploadedFile::fake()->image('b.png')]);

        $this->assertSame([$employee->refresh()->photo], Storage::disk('local')->files('employees'));
        $this->get(route('employees.photo', $employee))->assertOk();
    }

    public function test_devices_can_be_added_switched_off_and_deleted()
    {
        $employee = Employee::factory()->create();
        $this->actingAs(User::factory()->create(['role' => UserRole::Device]));

        $this->post(route('devices.store', $employee), ['name' => 'Laptop', 'mac_address' => 'AA:BB'])->assertSessionHasNoErrors();
        $device = $employee->devices()->sole();
        $this->patch(route('devices.update', $device), ['is_active' => false]);
        $this->assertFalse($device->refresh()->is_active);
        $this->delete(route('devices.destroy', $device));

        $this->assertSame(0, $employee->devices()->count());
        $this->assertSame(['Added device', 'Deactivated device', 'Deleted device'], ActivityLog::orderBy('id')->pluck('action')->all());
    }

    public function test_user_password_is_kept_unless_changed_and_own_role_is_fixed()
    {
        $mis = User::factory()->create();
        $other = User::factory()->create(['role' => UserRole::Hr]);
        $this->actingAs($mis);
        $input = ['name' => 'New', 'username' => 'newname', 'role' => 'msu'];

        $this->put(route('users.update', $other), [...$input, 'password' => ''])->assertSessionHasNoErrors();
        $this->assertSame(UserRole::Msu, $other->refresh()->role);
        $this->assertTrue(Hash::check('password', $other->password));

        $this->put(route('users.update', $other), [...$input, 'password' => 'changed-it', 'password_confirmation' => 'changed-it']);
        $this->assertTrue(Hash::check('changed-it', $other->refresh()->password));

        $this->put(route('users.update', $mis), ['name' => 'Me', 'username' => 'me', 'role' => 'hr'])->assertSessionHasErrors('role');
    }

    public function test_the_first_mis_account_is_created_from_the_server()
    {
        $this->artisan('user:create-mis', ['username' => 'admin', 'name' => 'MIS Admin'])
            ->expectsQuestion('Password', 'secret-pass')
            ->expectsQuestion('Repeat password', 'secret-pass')
            ->assertSuccessful();

        $user = User::sole();
        $this->assertSame(UserRole::Mis, $user->role);
        $this->assertTrue(Hash::check('secret-pass', $user->password));
    }

    public function test_the_ip_in_use_cannot_be_removed()
    {
        $ip = AllowedIp::create(['ip_address' => '10.0.0.5', 'label' => 'Office']);
        $this->actingAs(User::factory()->create())->withServerVariables(['REMOTE_ADDR' => '10.0.0.5']);

        $this->delete(route('allowed-ips.destroy', $ip))->assertSessionHasErrors('ip');
        $this->assertModelExists($ip);
    }
}
