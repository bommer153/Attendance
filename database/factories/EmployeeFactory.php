<?php

namespace Database\Factories;

use App\Enums\EmploymentType;
use App\Models\Employee;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Employee>
 */
class EmployeeFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'qr_code' => (string) fake()->unique()->numberBetween(1000000, 9999999),
            'first_name' => fake()->firstName(),
            'middle_name' => fake()->lastName(),
            'last_name' => fake()->lastName(),
            'employment_type' => fake()->randomElement(EmploymentType::cases()),
            'department' => fake()->randomElement(['CICT', 'CAS', 'CBM', 'CED', 'MIS', 'Registrar']),
        ];
    }
}
