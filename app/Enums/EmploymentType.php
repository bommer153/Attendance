<?php

namespace App\Enums;

enum EmploymentType: string
{
    case NonTeaching = 'non_teaching';
    case PartTime = 'part_time';
    case FullTime = 'full_time';

    public function label(): string
    {
        return match ($this) {
            self::NonTeaching => 'Non-Teaching',
            self::PartTime => 'Part-time Teaching',
            self::FullTime => 'Full-time Teaching',
        };
    }

    /** @return list<array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $type) => ['value' => $type->value, 'label' => $type->label()], self::cases());
    }
}
