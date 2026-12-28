<?php

namespace App\Enums;

enum UserRole: string
{
    case Mis = 'mis';
    case Msu = 'msu';
    case Hr = 'hr';
    case Device = 'device';

    public function label(): string
    {
        return match ($this) {
            self::Mis => 'MIS',
            self::Msu => 'MSU',
            self::Hr => 'HR',
            self::Device => 'Device / QR',
        };
    }

    /**
     * Employees whose attendance and schedule this role handles.
     *
     * @return list<EmploymentType>
     */
    public function attendanceTypes(): array
    {
        return match ($this) {
            self::Mis => EmploymentType::cases(),
            self::Msu => [EmploymentType::PartTime, EmploymentType::FullTime],
            self::Hr => [EmploymentType::NonTeaching],
            self::Device => [],
        };
    }

    /**
     * Employees this role can look up.
     *
     * @return list<EmploymentType>
     */
    public function visibleTypes(): array
    {
        return $this === self::Msu ? $this->attendanceTypes() : EmploymentType::cases();
    }

    /** @return list<array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $role) => ['value' => $role->value, 'label' => $role->label()], self::cases());
    }
}
