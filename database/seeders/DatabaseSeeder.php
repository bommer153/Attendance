<?php

namespace Database\Seeders;

use App\Enums\EmploymentType;
use App\Enums\UserRole;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Demo data for local development only.
     */
    public function run(): void
    {
        if (! app()->isLocal()) {
            $this->command->warn('Skipped: demo data is for local development only.');

            return;
        }

        foreach (UserRole::cases() as $role) {
            User::factory()->create(['name' => $role->label().' Demo', 'username' => $role->value, 'role' => $role]);
        }

        $this->call(PostSeeder::class);

        Employee::factory(40)->create()->each(function (Employee $employee) {
            $blocks = match ($employee->employment_type) {
                // Part-timers teach a few separate classes, everyone else works 8 to 5.
                EmploymentType::PartTime => [[1, '08:00', '10:00'], [1, '13:00', '16:00'], [3, '08:00', '10:00'], [5, '13:00', '16:00']],
                default => array_map(fn (int $day) => [$day, '08:00', '17:00'], range(1, 5)),
            };
            $employee->schedules()->createMany(array_map(fn (array $block) => [
                'effective_from' => now()->subMonths(2)->startOfMonth()->toDateString(),
                'day' => $block[0], 'time_in' => $block[1], 'time_out' => $block[2],
            ], $blocks));

            for ($day = now()->subDays(20)->startOfDay(); $day->lt(today()); $day = $day->addDay()) {
                if ($shift = $employee->load('schedules')->shiftOn($day)) {
                    $employee->attendances()->create([
                        'date' => $day->toDateString(),
                        'time_in' => $shift['start']->addMinutes(random_int(-20, 15)),
                        'time_out' => random_int(1, 12) === 1 ? null : $shift['end']->addMinutes(random_int(-10, 30)),
                    ]);
                }
            }

            $employee->devices()->create(['name' => 'Phone', 'mac_address' => fake()->macAddress()]);
        });
    }
}
