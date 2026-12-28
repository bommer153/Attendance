<?php

namespace App\Http\Controllers;

use App\Enums\EmploymentType;
use App\Exports\DevicesExport;
use App\Models\ActivityLog;
use App\Models\Device;
use App\Models\Employee;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DeviceController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $this->filters($request);
        $matching = fn () => Device::query()->whereHas('employee', fn (Builder $query) => $query->filter($filters));

        return Inertia::render('devices/index', [
            'filters' => $filters,
            'departments' => Employee::departments(),
            'types' => EmploymentType::options(),
            'active' => $matching()->where('is_active', true)->count(),
            'inactive' => $matching()->where('is_active', false)->count(),
            'employees' => $this->query($filters)->paginate(50)->withQueryString()->through(fn (Employee $employee) => [
                'id' => $employee->id,
                'name' => $employee->name,
                'type' => $employee->employment_type->label(),
                'department' => $employee->department,
                'devices' => $employee->devices->map->only(['id', 'name', 'mac_address', 'is_active']),
            ]),
        ]);
    }

    public function export(Request $request): BinaryFileResponse
    {
        return Excel::download(new DevicesExport($this->query($this->filters($request))->get()), 'employee-devices.xlsx');
    }

    public function store(Request $request, Employee $employee): RedirectResponse
    {
        $device = $employee->devices()->create($request->validate([
            'name' => ['required', 'string', 'max:255'],
            'mac_address' => ['required', 'string', 'max:255'],
        ]));

        return $this->logged('Added device', $device);
    }

    public function update(Request $request, Device $device): RedirectResponse
    {
        $device->update($request->validate(['is_active' => ['required', 'boolean']]));

        return $this->logged($device->is_active ? 'Activated device' : 'Deactivated device', $device);
    }

    public function destroy(Device $device): RedirectResponse
    {
        $device->delete();

        return $this->logged('Deleted device', $device);
    }

    private function logged(string $action, Device $device): RedirectResponse
    {
        ActivityLog::record($action, $device->employee, $device->only(['name', 'mac_address']));
        Inertia::flash('toast', ['type' => 'success', 'message' => $action.'.']);

        return back();
    }

    /** @return array<string, string|null> */
    private function filters(Request $request): array
    {
        return $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'department' => ['nullable', 'string'],
            'type' => ['nullable', 'string'],
        ]);
    }

    /**
     * @param  array<string, string|null>  $filters
     * @return Builder<Employee>
     */
    private function query(array $filters): Builder
    {
        return Employee::query()->with('devices')->filter($filters)
            ->orderBy('last_name')->orderBy('first_name')->orderBy('id');
    }
}
