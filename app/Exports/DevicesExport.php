<?php

namespace App\Exports;

use App\Models\Device;
use App\Models\Employee;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

/** @implements WithMapping<Employee> */
class DevicesExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
{
    /** @param  Collection<int, Employee>  $employees */
    public function __construct(private Collection $employees) {}

    /** @return Collection<int, Employee> */
    public function collection(): Collection
    {
        return $this->employees;
    }

    /** @return list<string> */
    public function headings(): array
    {
        return ['Name', 'Active Devices', 'Inactive Devices', 'Position', 'Department'];
    }

    /**
     * @param  Employee  $row
     * @return list<string>
     */
    public function map($row): array
    {
        $list = fn (bool $active): string => $row->devices->where('is_active', $active)
            ->map(fn (Device $device) => "{$device->name} / {$device->mac_address}")->implode(', ') ?: 'None';

        return [$row->name, $list(true), $list(false), $row->employment_type->label(), $row->department];
    }
}
