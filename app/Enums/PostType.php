<?php

namespace App\Enums;

enum PostType: string
{
    case Announcement = 'announcement';
    case News = 'news';
    case Event = 'event';

    public function label(): string
    {
        return ucfirst($this->value);
    }

    /** @return list<array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $type) => ['value' => $type->value, 'label' => $type->label()], self::cases());
    }
}
