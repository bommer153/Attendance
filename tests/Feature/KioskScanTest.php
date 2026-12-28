<?php

namespace Tests\Feature;

use App\Models\AccessLog;
use App\Models\AllowedIp;
use App\Models\Attendance;
use App\Models\Employee;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class KioskScanTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('snap');
    }

    private function scanAt(string $time, string $qrCode = '1234567'): TestResponse
    {
        $this->travelTo(CarbonImmutable::parse($time));

        return $this->post(route('scan'), ['qr_code' => $qrCode, 'photo' => UploadedFile::fake()->image('snap.jpg')], ['Accept' => 'application/json']);
    }

    public function test_a_day_of_scans_follows_the_time_in_and_time_out_rules()
    {
        Employee::factory()->create(['qr_code' => '1234567']);

        $this->scanAt('2026-12-28 08:00:00')->assertOk()->assertJson(['status' => 'time_in', 'time_in' => '8:00 AM']);
        $this->scanAt('2026-12-28 08:59:59')->assertJson(['status' => 'too_soon']);
        $this->assertNull(Attendance::sole()->time_out);

        $this->scanAt('2026-12-28 09:00:00')->assertJson(['status' => 'time_out', 'time_out' => '9:00 AM', 'worked' => 60]);
        $this->scanAt('2026-12-28 17:00:00')->assertJson(['status' => 'already_out', 'time_out' => '9:00 AM']);

        $this->scanAt('2026-12-29 08:00:00')->assertJson(['status' => 'time_in']);
        $this->assertSame(2, Attendance::count());
    }

    public function test_photos_are_saved_in_year_month_week_folders()
    {
        Employee::factory()->create(['qr_code' => '1234567']);

        foreach (['2026-12-01' => 1, '2026-12-07' => 1, '2026-12-08' => 2, '2026-12-28' => 4, '2026-12-31' => 5] as $date => $week) {
            $this->scanAt("{$date} 08:00:00")->assertOk();
            Storage::disk('snap')->assertExists("2026/12-December/Week-{$week}/In-{$date}-1234567.jpg");
        }

        $this->scanAt('2027-01-04 08:00:00');
        $this->scanAt('2027-01-04 17:00:00');
        Storage::disk('snap')->assertExists('2027/01-January/Week-1/Out-2027-01-04-1234567.jpg');
    }

    public function test_unknown_qr_code_keeps_a_photo_but_cannot_escape_the_folder()
    {
        $this->scanAt('2026-12-28 08:00:00', '../../evil.php')->assertJson(['status' => 'not_found', 'employee' => null]);

        $this->assertSame(0, Attendance::count());
        $this->assertSame(['2026/12-December/Week-4/Not-Found-2026-12-28-080000-_evil_php.jpg'], Storage::disk('snap')->allFiles());
    }

    public function test_a_scan_without_a_photo_is_rejected()
    {
        Employee::factory()->create(['qr_code' => '1234567']);

        $this->postJson(route('scan'), ['qr_code' => '1234567'])->assertJsonValidationErrors('photo');
        $this->assertSame(0, Attendance::count());
    }

    public function test_only_allowed_ips_can_open_the_kiosk()
    {
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.5']);

        $this->get('/')->assertForbidden();
        $this->get('/')->assertForbidden();
        $this->assertSame(1, AccessLog::count());

        AllowedIp::create(['ip_address' => '10.0.0.5', 'label' => 'Kiosk']);
        $this->get('/')->assertOk();
    }
}
