<?php

namespace App\Exports;

use App\Models\Attendance;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStrictNullComparison;

/** @implements WithMapping<Attendance> */
class AttendanceExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping, WithStrictNullComparison
{
    /** @param  Collection<int, Attendance>  $attendances */
    public function __construct(private Collection $attendances) {}

    /** @return Collection<int, Attendance> */
    public function collection(): Collection
    {
        return $this->attendances;
    }

    /** @return list<string> */
    public function headings(): array
    {
        return ['Date', 'Department', 'Name', 'Position', 'Time In', 'Time Out', 'Total Hours', 'Late (min)', 'Undertime (min)'];
    }

    /**
     * @param  Attendance  $row
     * @return list<mixed>
     */
    public function map($row): array
    {
        $minutes = $row->minutes();

        return [
            $row->date,
            $row->employee->department,
            $row->employee->name,
            $row->employee->employment_type->label(),
            $row->time_in->format('h:i A'),
            $row->time_out?->format('h:i A'),
            round($minutes['worked'] / 60, 2),
            $minutes['late'],
            $minutes['undertime'],
        ];
    }
}
