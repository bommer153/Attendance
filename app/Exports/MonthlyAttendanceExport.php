<?php

namespace App\Exports;

use App\Models\Employee;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;

class MonthlyAttendanceExport implements FromView, ShouldAutoSize
{
    /** @param  Collection<int, Employee>  $employees  with schedules and the month's attendances loaded */
    public function __construct(private CarbonImmutable $month, private Collection $employees) {}

    public function view(): View
    {
        return view('exports.attendance-month', [
            'days' => array_map(fn (int $day) => $this->month->setDay($day), range(1, $this->month->daysInMonth)),
            'rows' => $this->employees->map(function (Employee $employee) {
                $cells = $employee->attendances->mapWithKeys(fn ($attendance) => [$attendance->date => [
                    'in' => $attendance->time_in->format('h:i A'),
                    'out' => $attendance->time_out?->format('h:i A'),
                    ...$attendance->setRelation('employee', $employee)->minutes(),
                ]]);

                return [
                    'employee' => $employee,
                    'cells' => $cells,
                    'days_present' => $cells->count(),
                    'worked' => $cells->sum('worked'),
                    'late' => $cells->sum('late'),
                    'undertime' => $cells->sum('undertime'),
                ];
            }),
        ]);
    }
}
