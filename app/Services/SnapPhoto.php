<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;

class SnapPhoto
{
    /**
     * Store a kiosk photo under Year/Month/Week, e.g. 2026/12-December/Week-4/In-2026-12-28-1234567.jpg.
     * Weeks count from the 1st: days 1-7 are Week-1, days 29-31 are Week-5.
     *
     * @return string|null path on the "snap" disk, or null when it could not be saved
     */
    public static function store(UploadedFile $photo, CarbonImmutable $at, string $name): ?string
    {
        $folder = $at->format('Y/m-F').'/Week-'.$at->weekOfMonth;

        // QR text comes from the scanner, so keep only filename-safe characters.
        $name = preg_replace('/[^A-Za-z0-9_-]+/', '_', $name);

        return $photo->storeAs($folder, "{$name}.jpg", 'snap') ?: null;
    }
}
