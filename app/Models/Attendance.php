<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $employee_id
 * @property string $date
 * @property CarbonImmutable $time_in
 * @property CarbonImmutable|null $time_out
 * @property string|null $photo_in
 * @property string|null $photo_out
 * @property-read Employee $employee
 */
#[Fillable(['employee_id', 'date', 'time_in', 'time_out', 'photo_in', 'photo_out'])]
class Attendance extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['time_in' => 'immutable_datetime', 'time_out' => 'immutable_datetime'];
    }

    /** @return BelongsTo<Employee, $this> */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    /**
     * Minutes worked, late and undertime. Late and undertime are null without a schedule.
     *
     * @return array{worked: int, late: int|null, undertime: int|null}
     */
    public function minutes(): array
    {
        $shift = $this->employee->shiftOn(CarbonImmutable::parse($this->date));

        return [
            'worked' => $this->time_out ? (int) $this->time_in->diffInMinutes($this->time_out) : 0,
            'late' => $shift ? max(0, (int) $shift['start']->diffInMinutes($this->time_in)) : null,
            'undertime' => $shift && $this->time_out ? max(0, (int) $this->time_out->diffInMinutes($shift['end'])) : null,
        ];
    }

    /** @return array<string, mixed> */
    public function toRow(): array
    {
        return [
            'id' => $this->id,
            'date' => $this->date,
            'time_in' => $this->time_in->format('Y-m-d\TH:i'),
            'time_out' => $this->time_out?->format('Y-m-d\TH:i'),
            'has_photo_in' => $this->photo_in !== null,
            'has_photo_out' => $this->photo_out !== null,
            ...$this->minutes(),
        ];
    }
}
