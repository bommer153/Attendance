<?php

namespace App\Http\Controllers;

use App\Enums\EmploymentType;
use App\Models\ActivityLog;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Schedule;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EmployeeController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'department' => ['nullable', 'string'],
            'type' => ['nullable', 'string'],
        ]);
        $visible = Employee::query()->whereIn('employment_type', $request->user()->role->visibleTypes());

        // Scanning an ID into the search box opens that employee.
        if (isset($filters['search']) && $scanned = (clone $visible)->firstWhere('qr_code', $filters['search'])) {
            return to_route('employees.show', $scanned);
        }

        return Inertia::render('employees/index', [
            'filters' => $filters,
            'departments' => Employee::departments(),
            'types' => EmploymentType::options(),
            'employees' => $visible->filter($filters)
                ->orderBy('last_name')->orderBy('first_name')->orderBy('id')
                ->paginate(50)->withQueryString()
                ->through(fn (Employee $employee) => $this->summary($employee)),
        ]);
    }

    public function show(Employee $employee): Response
    {
        Gate::authorize('view-employee', $employee);

        return Inertia::render('employees/show', [
            'employee' => [
                ...$this->summary($employee),
                ...$employee->only(['first_name', 'middle_name', 'last_name', 'qr_code', 'employment_type']),
                'qr_svg' => $employee->qrSvg(),
            ],
            'types' => EmploymentType::options(),
            'today' => today()->toDateString(),
            'devices' => Gate::allows('manage-devices')
                ? $employee->devices->map->only(['id', 'name', 'mac_address', 'is_active'])
                : null,
            'schedules' => Gate::allows('manage-attendance', $employee)
                ? $employee->schedules->groupBy('effective_from')->sortKeysDesc()
                    ->map(fn ($blocks, $from) => [
                        'effective_from' => $from,
                        'blocks' => $blocks->map(fn (Schedule $block) => [
                            'day' => $block->day,
                            'time_in' => substr($block->time_in, 0, 5),
                            'time_out' => substr($block->time_out, 0, 5),
                        ])->values(),
                    ])->values()
                : null,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $employee = Employee::create($request->validate([
            ...$this->rules(),
            'qr_code' => ['required', 'string', 'max:255', Rule::unique('employees')],
        ]));
        ActivityLog::record('Added employee', $employee);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Employee added.']);

        return to_route('employees.show', $employee);
    }

    public function update(Request $request, Employee $employee): RedirectResponse
    {
        $employee->fill($request->validate($this->rules()));
        $changes = $employee->getDirty();

        if ($changes) {
            $before = array_intersect_key($employee->getRawOriginal(), $changes);
            $employee->save();
            ActivityLog::record('Updated profile', $employee, ['before' => $before, 'after' => $changes]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Profile updated.']);

        return back();
    }

    public function updatePhoto(Request $request, Employee $employee): RedirectResponse
    {
        $request->validate(['photo' => ['required', 'image', 'mimes:jpg,jpeg,png', 'max:5120']]);

        $old = $employee->photo;
        $path = $request->file('photo')->store('employees', 'local');
        abort_if($path === false, 500, 'The photo could not be saved.');

        $employee->forceFill(['photo' => $path])->save();
        if ($old) {
            Storage::disk('local')->delete($old);
        }
        ActivityLog::record('Updated photo', $employee);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Photo updated.']);

        return back();
    }

    public function photo(Employee $employee): StreamedResponse
    {
        Gate::authorize('view-employee', $employee);
        abort_unless($employee->photo && Storage::disk('local')->exists($employee->photo), 404);

        return Storage::disk('local')->response($employee->photo);
    }

    public function timesheet(Request $request, Employee $employee): Response
    {
        Gate::authorize('manage-attendance', $employee);

        $input = $request->validate(['month' => ['nullable', 'date_format:Y-m']]);
        $month = CarbonImmutable::parse(($input['month'] ?? now()->format('Y-m')).'-01');
        $employee->load('schedules');

        $attendances = $employee->attendances()
            ->whereBetween('date', [$month->toDateString(), $month->endOfMonth()->toDateString()])
            ->get()
            ->mapWithKeys(fn (Attendance $attendance) => [$attendance->date => $attendance->setRelation('employee', $employee)->toRow()]);

        $days = [];
        for ($day = $month; $day->isSameMonth($month); $day = $day->addDay()) {
            $shift = $employee->shiftOn($day);
            $days[] = [
                'date' => $day->toDateString(),
                'label' => $day->format('M j, D'),
                'half' => $day->day <= 15 ? 1 : 2,
                'shift' => $shift ? $shift['start']->format('g:i A').' - '.$shift['end']->format('g:i A') : null,
                'is_today' => $day->isToday(),
                'editable' => $day->isPast(),
                'attendance' => $attendances[$day->toDateString()] ?? null,
            ];
        }

        $siblings = fn () => Employee::query()->whereIn('employment_type', $request->user()->role->attendanceTypes());

        return Inertia::render('employees/timesheet', [
            'employee' => $this->summary($employee),
            'month' => $month->format('Y-m'),
            'monthLabel' => $month->format('F Y'),
            'days' => $days,
            'previousId' => $siblings()->where('id', '<', $employee->id)->max('id'),
            'nextId' => $siblings()->where('id', '>', $employee->id)->min('id'),
            'edits' => ActivityLog::with(['user', 'employee'])
                ->whereBelongsTo($employee)
                ->where('action', 'Edited attendance time')
                ->whereLike('details->date', $month->format('Y-m').'-%')
                ->latest('id')->get()->map->toRow(),
        ]);
    }

    /** @return array<string, mixed> */
    private function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:255'],
            'middle_name' => ['nullable', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'employment_type' => ['required', Rule::enum(EmploymentType::class)],
            'department' => ['required', 'string', 'max:255'],
        ];
    }

    /** @return array<string, mixed> */
    private function summary(Employee $employee): array
    {
        return [
            'id' => $employee->id,
            'name' => $employee->name,
            'type' => $employee->employment_type->label(),
            'department' => $employee->department,
            'has_photo' => $employee->photo !== null,
            'can_manage_attendance' => Gate::allows('manage-attendance', $employee),
        ];
    }
}
