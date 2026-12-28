<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Employee;
use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;

class RecordScan
{
    /** Scans this soon after time in are ignored, so a double scan is not a time out. */
    private const MINUTES_BEFORE_TIME_OUT = 60;

    /**
     * First scan of the day is time in, the next one after an hour is time out, later ones are ignored.
     *
     * @return array{status: 'not_found'|'time_in'|'too_soon'|'time_out'|'already_out', attendance: Attendance|null}
     */
    public function handle(string $qrCode, UploadedFile $photo): array
    {
        $now = CarbonImmutable::now();
        $employee = Employee::firstWhere('qr_code', $qrCode);

        if (! $employee) {
            SnapPhoto::store($photo, $now, 'Not-Found-'.$now->format('Y-m-d-His').'-'.mb_substr($qrCode, 0, 40));

            return ['status' => 'not_found', 'attendance' => null];
        }

        // The unique (employee, date) key makes this safe when two kiosks scan at once.
        $attendance = Attendance::createOrFirst(
            ['employee_id' => $employee->id, 'date' => $now->toDateString()],
            ['time_in' => $now],
        );
        $attendance->setRelation('employee', $employee);

        if ($attendance->wasRecentlyCreated) {
            $attendance->update(['photo_in' => SnapPhoto::store($photo, $now, "In-{$attendance->date}-{$qrCode}")]);

            return ['status' => 'time_in', 'attendance' => $attendance];
        }

        if ($attendance->time_out) {
            return ['status' => 'already_out', 'attendance' => $attendance];
        }

        if ($now->lt($attendance->time_in->addMinutes(self::MINUTES_BEFORE_TIME_OUT))) {
            return ['status' => 'too_soon', 'attendance' => $attendance];
        }

        $attendance->update([
            'time_out' => $now,
            'photo_out' => SnapPhoto::store($photo, $now, "Out-{$attendance->date}-{$qrCode}"),
        ]);

        return ['status' => 'time_out', 'attendance' => $attendance];
    }
}
