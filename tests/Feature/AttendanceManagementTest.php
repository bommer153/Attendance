<?php

namespace Tests\Feature;

use App\Enums\EmploymentType;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AttendanceManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(CarbonImmutable::parse('2026-12-28 18:00:00')); // a Monday
    }

    private function user(UserRole $role): User
    {
        return User::factory()->create(['role' => $role]);
    }

    private function employee(EmploymentType $type = EmploymentType::FullTime): Employee
    {
        return Employee::factory()->create(['employment_type' => $type]);
    }

    /** @param  array<string, mixed>  $extra */
    private function attend(Employee $employee, string $in, ?string $out, array $extra = []): Attendance
    {
        return Attendance::create(['employee_id' => $employee->id, 'date' => substr($in, 0, 10), 'time_in' => $in, 'time_out' => $out, ...$extra]);
    }

    public function test_editing_a_time_logs_who_changed_what_and_why()
    {
        $msu = $this->user(UserRole::Msu);
        $employee = $this->employee();
        $attendance = $this->attend($employee, '2026-12-28 08:00:45', null);

        $this->actingAs($msu)->put(route('attendance.update', [$employee, '2026-12-28']), [
            'time_in' => '2026-12-28T08:00', 'time_out' => '2026-12-28T17:00', 'reason' => 'Forgot to time out',
        ])->assertSessionHasNoErrors();

        $attendance->refresh();
        $this->assertSame('08:00:45', $attendance->time_in->format('H:i:s'), 'an unchanged time keeps its seconds');
        $this->assertSame('17:00:00', $attendance->time_out?->format('H:i:s'));

        $log = ActivityLog::sole();
        $this->assertSame($msu->id, $log->user?->id);
        $this->assertSame($employee->id, $log->employee?->id);
        $this->assertEquals([
            'date' => '2026-12-28',
            'before' => ['time_in' => '2026-12-28 08:00', 'time_out' => null],
            'after' => ['time_in' => '2026-12-28 08:00', 'time_out' => '2026-12-28 17:00'],
            'reason' => 'Forgot to time out',
        ], $log->details);

        $this->get(route('employees.timesheet', [$employee, 'month' => '2026-12']))
            ->assertInertia(fn (Assert $page) => $page->has('edits', 1)->has('days', 31));
        $this->get(route('employees.timesheet', [$employee, 'month' => '2026-11']))
            ->assertInertia(fn (Assert $page) => $page->has('edits', 0)->has('days', 30));
    }

    public function test_a_missing_day_and_an_overnight_shift_can_be_added()
    {
        $employee = $this->employee();

        $this->actingAs($this->user(UserRole::Mis))->put(route('attendance.update', [$employee, '2026-12-26']), [
            'time_in' => '2026-12-26T22:00', 'time_out' => '2026-12-27T06:00', 'reason' => 'Night duty',
        ])->assertSessionHasNoErrors();

        $attendance = Attendance::sole();
        $this->assertSame('2026-12-26', $attendance->date);
        $this->assertSame(480, $attendance->minutes()['worked']);
        $this->assertNull(ActivityLog::sole()->details['before'] ?? null);
    }

    public function test_impossible_times_and_missing_reasons_are_rejected()
    {
        $employee = $this->employee();
        $this->actingAs($this->user(UserRole::Mis));
        $save = fn (array $input) => $this->put(route('attendance.update', [$employee, '2026-12-26']), [
            'time_in' => '2026-12-26T08:00', 'time_out' => '2026-12-26T17:00', 'reason' => 'x', ...$input,
        ]);

        $save(['reason' => ''])->assertSessionHasErrors('reason');
        $save(['time_out' => '2026-12-26T07:00'])->assertSessionHasErrors('time_out');
        $save(['time_out' => '2026-12-27T08:01'])->assertSessionHasErrors('time_out');
        $save(['time_in' => '2026-12-25T08:00'])->assertSessionHasErrors('time_in');
        $save(['time_out' => '2026-12-28T19:00'])->assertSessionHasErrors('time_out');
        $this->assertSame(0, Attendance::count());
    }

    public function test_each_office_only_handles_its_own_employees()
    {
        $teacher = $this->attend($this->employee(EmploymentType::PartTime), '2026-12-28 08:00', null);
        $staff = $this->attend($this->employee(EmploymentType::NonTeaching), '2026-12-28 08:00', null);
        $input = ['time_in' => '2026-12-28T08:30', 'reason' => 'x'];

        foreach ([[UserRole::Msu, $teacher, $staff], [UserRole::Hr, $staff, $teacher]] as [$role, $own, $other]) {
            $this->actingAs($this->user($role));
            $this->get(route('attendance.index'))->assertInertia(fn (Assert $page) => $page
                ->has('attendances.data', 1)->where('attendances.data.0.id', $own->id));
            $this->get(route('employees.timesheet', $own->employee))->assertOk();
            $this->get(route('employees.timesheet', $other->employee))->assertForbidden();
            $this->put(route('attendance.update', [$other->employee, '2026-12-28']), $input)->assertForbidden();
            $this->get(route('attendance.photo', [$other, 'in']))->assertForbidden();
            $this->post(route('schedules.store', $other->employee))->assertForbidden();
            $this->get(route('users.index'))->assertForbidden();
            $this->get(route('devices.index'))->assertForbidden();
        }

        $this->actingAs($this->user(UserRole::Mis))->get(route('attendance.index'))
            ->assertInertia(fn (Assert $page) => $page->has('attendances.data', 2));
        $this->actingAs($this->user(UserRole::Device))->get(route('attendance.index'))->assertForbidden();
        $this->actingAs($this->user(UserRole::Msu))->put(route('employees.update', $teacher->employee))->assertForbidden();
    }

    public function test_late_and_undertime_use_the_schedule_in_effect_on_that_day()
    {
        $employee = $this->employee(EmploymentType::PartTime);
        $this->actingAs($this->user(UserRole::Msu));
        $save = fn (string $from, array $blocks) => $this->post(route('schedules.store', $employee), ['effective_from' => $from, 'blocks' => $blocks])->assertSessionHasNoErrors();

        // Two classes on Mondays, then a new semester that starts later in the day.
        $save('2026-12-01', [['day' => 1, 'time_in' => '08:00', 'time_out' => '10:00'], ['day' => 1, 'time_in' => '13:00', 'time_out' => '16:00']]);
        $save('2026-12-28', [['day' => 1, 'time_in' => '10:00', 'time_out' => '12:00']]);

        $old = $this->attend($employee, '2026-12-21 08:15:30', '2026-12-21 15:30:00');
        $new = $this->attend($employee, '2026-12-28 09:50:00', '2026-12-28 12:05:00');
        $unscheduled = $this->attend($employee, '2026-12-22 09:00:00', '2026-12-22 10:00:00');

        $this->assertSame(['worked' => 434, 'late' => 15, 'undertime' => 30], $old->minutes());
        $this->assertSame(['worked' => 135, 'late' => 0, 'undertime' => 0], $new->minutes());
        $this->assertSame(['worked' => 60, 'late' => null, 'undertime' => null], $unscheduled->minutes());

        $this->delete(route('schedules.destroy', [$employee, '2026-12-28']))->assertSessionHasNoErrors();
        $this->assertSame(110, Attendance::findOrFail($new->id)->minutes()['late']);
    }

    public function test_daily_summary_counts_follow_the_filters()
    {
        $mondayShift = ['effective_from' => '2026-12-01', 'day' => 1, 'time_in' => '08:00', 'time_out' => '17:00'];
        [$late, $complete, $absent, $unscheduled] = Employee::factory(4)->create(['employment_type' => EmploymentType::FullTime, 'department' => 'CAS'])->all();
        foreach ([$late, $complete, $absent] as $employee) {
            $employee->schedules()->create($mondayShift);
        }
        Employee::factory()->create(['employment_type' => EmploymentType::NonTeaching])->schedules()->create($mondayShift);
        $this->attend($late, '2026-12-28 08:20', null);
        $this->attend($complete, '2026-12-28 07:50', '2026-12-28 17:00');
        $this->attend($unscheduled, '2026-12-28 09:00', '2026-12-28 10:00');
        $this->actingAs($this->user(UserRole::Msu));

        $this->get(route('attendance.index'))->assertInertia(fn (Assert $page) => $page
            ->where('summary', ['present' => 3, 'late' => 1, 'no_time_out' => 1, 'not_in' => 1, 'scheduled' => 3]));
        $this->get(route('attendance.index', ['department' => 'CICT']))->assertInertia(fn (Assert $page) => $page
            ->where('summary.scheduled', 0));
        $this->get(route('attendance.index', ['from' => '2026-12-01', 'to' => '2026-12-28']))->assertInertia(fn (Assert $page) => $page
            ->where('summary', null));
    }

    public function test_a_schedule_must_end_after_it_starts()
    {
        $this->actingAs($this->user(UserRole::Mis))->post(route('schedules.store', $this->employee()), [
            'effective_from' => '2026-12-01', 'blocks' => [['day' => 1, 'time_in' => '10:00', 'time_out' => '09:00']],
        ])->assertSessionHasErrors('blocks.0.time_out');
    }

    public function test_exports_download_for_any_month()
    {
        $employee = $this->employee();
        $this->attend($employee, '2026-02-03 08:00', '2026-02-03 17:00');
        $this->actingAs($this->user(UserRole::Mis));

        $this->get(route('attendance.export', ['from' => '2026-02-01', 'to' => '2026-02-28']))->assertDownload('attendance-2026-02-01-to-2026-02-28.xlsx');
        $this->get(route('attendance.export-month', ['month' => '2026-02']))->assertDownload('attendance-2026-02.xlsx');
        $this->get(route('devices.export'))->assertDownload('employee-devices.xlsx');
    }
}
