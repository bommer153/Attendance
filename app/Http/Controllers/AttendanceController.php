<?php

namespace App\Http\Controllers;

use App\Enums\EmploymentType;
use App\Exports\AttendanceExport;
use App\Exports\MonthlyAttendanceExport;
use App\Models\ActivityLog;
use App\Models\Attendance;
use App\Models\Employee;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttendanceController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $this->filters($request);

        return Inertia::render('attendance/index', [
            'filters' => $filters,
            'departments' => Employee::departments(),
            'types' => EmploymentType::options(),
            'today' => today()->toDateString(),
            'summary' => $filters['from'] === $filters['to'] ? $this->daySummary($request, $filters) : null,
            'attendances' => $this->query($request, $filters)->paginate(50)->withQueryString()->through(fn (Attendance $attendance) => [
                ...$attendance->toRow(),
                'employee' => $attendance->employee->only(['id', 'name', 'department']),
            ]),
        ]);
    }

    public function export(Request $request): BinaryFileResponse
    {
        $filters = $this->filters($request);

        return Excel::download(
            new AttendanceExport($this->query($request, $filters)->get()),
            "attendance-{$filters['from']}-to-{$filters['to']}.xlsx",
        );
    }

    /** One row per employee, one group of columns per day. */
    public function exportMonth(Request $request): BinaryFileResponse
    {
        $input = $request->validate([
            'month' => ['required', 'date_format:Y-m'],
            'department' => ['nullable', 'string'],
            'type' => ['nullable', 'string'],
        ]);
        $month = CarbonImmutable::parse($input['month'].'-01');

        $employees = Employee::query()
            ->whereIn('employment_type', $request->user()->role->attendanceTypes())
            ->filter(['department' => $input['department'] ?? null, 'type' => $input['type'] ?? null])
            ->with(['schedules', 'attendances' => fn ($query) => $query
                ->whereBetween('date', [$month->toDateString(), $month->endOfMonth()->toDateString()])])
            ->orderBy('department')->orderBy('last_name')->orderBy('first_name')
            ->get();

        return Excel::download(new MonthlyAttendanceExport($month, $employees), "attendance-{$input['month']}.xlsx");
    }

    /** Correct the times of a day, or add the day when the employee never scanned. Every change is logged. */
    public function update(Request $request, Employee $employee, string $date): RedirectResponse
    {
        Gate::authorize('manage-attendance', $employee);

        $input = validator([...$request->all(), 'date' => $date], [
            'date' => ['required', 'date_format:Y-m-d'],
            'time_in' => ['required', 'date_format:Y-m-d\TH:i', 'before_or_equal:now'],
            'time_out' => ['nullable', 'date_format:Y-m-d\TH:i', 'after:time_in', 'before_or_equal:now'],
            'reason' => ['required', 'string', 'max:255'],
        ])->validate();

        $timeIn = CarbonImmutable::parse($input['time_in']);
        $timeOut = isset($input['time_out']) ? CarbonImmutable::parse($input['time_out']) : null;

        if ($timeIn->toDateString() !== $date) {
            throw ValidationException::withMessages(['time_in' => 'Time in must be on '.$date.'.']);
        }

        // Overnight shifts may end the next day, but not later than 24 hours after time in.
        if ($timeOut?->gt($timeIn->addDay())) {
            throw ValidationException::withMessages(['time_out' => 'Time out must be within 24 hours of time in.']);
        }

        $attendance = Attendance::firstOrNew(['employee_id' => $employee->id, 'date' => $date]);
        $before = $attendance->exists ? $this->times($attendance) : null;

        // The form has no seconds, so leave a time alone when its minute did not change.
        if ($before === null || $before['time_in'] !== $timeIn->format('Y-m-d H:i')) {
            $attendance->time_in = $timeIn;
        }
        if ($before === null || $before['time_out'] !== $timeOut?->format('Y-m-d H:i')) {
            $attendance->time_out = $timeOut;
        }

        if ($attendance->isDirty()) {
            $attendance->getConnection()->transaction(function () use ($attendance, $employee, $before, $input) {
                $attendance->save();

                ActivityLog::record('Edited attendance time', $employee, [
                    'date' => $input['date'],
                    'before' => $before,
                    'after' => $this->times($attendance),
                    'reason' => $input['reason'],
                ]);
            });
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Attendance saved.']);

        return back();
    }

    public function photo(Attendance $attendance, string $type): StreamedResponse
    {
        Gate::authorize('manage-attendance', $attendance->employee);

        $path = $type === 'in' ? $attendance->photo_in : $attendance->photo_out;
        abort_unless($path && Storage::disk('snap')->exists($path), 404);

        return Storage::disk('snap')->response($path);
    }

    /** @return array{from: string, to: string, search: string|null, department: string|null, type: string|null} */
    private function filters(Request $request): array
    {
        $input = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'search' => ['nullable', 'string', 'max:100'],
            'department' => ['nullable', 'string'],
            'type' => ['nullable', 'string'],
        ]);
        $from = $input['from'] ?? today()->toDateString();

        return [
            'from' => $from,
            'to' => $input['to'] ?? $from,
            'search' => $input['search'] ?? null,
            'department' => $input['department'] ?? null,
            'type' => $input['type'] ?? null,
        ];
    }

    /**
     * @param  array<string, string|null>  $filters
     * @return Builder<Attendance>
     */
    private function query(Request $request, array $filters): Builder
    {
        return Attendance::query()
            ->with('employee.schedules')
            ->whereBetween('date', [$filters['from'], $filters['to']])
            ->whereHas('employee', fn (Builder $query) => $query
                ->whereIn('employment_type', $request->user()->role->attendanceTypes())
                ->filter($filters))
            ->orderByDesc('date')
            ->orderBy('time_in')
            ->orderBy('id');
    }

    /**
     * Headline counts for one day, using the same filters as the list.
     *
     * @param  array<string, string|null>  $filters
     * @return array{present: int, late: int, no_time_out: int, not_in: int, scheduled: int}
     */
    private function daySummary(Request $request, array $filters): array
    {
        $day = CarbonImmutable::parse($filters['from']);
        $summary = ['present' => 0, 'late' => 0, 'no_time_out' => 0, 'not_in' => 0, 'scheduled' => 0];

        $employees = Employee::query()
            ->whereIn('employment_type', $request->user()->role->attendanceTypes())
            ->filter($filters)
            ->with(['schedules', 'attendances' => fn ($query) => $query->where('date', $filters['from'])])
            ->get();

        foreach ($employees as $employee) {
            $attendance = $employee->attendances->first()?->setRelation('employee', $employee);
            $scheduled = $employee->shiftOn($day) !== null;

            $summary['scheduled'] += (int) $scheduled;
            $summary['present'] += (int) ($attendance !== null);
            $summary['late'] += (int) ($attendance && $attendance->minutes()['late'] > 0);
            $summary['no_time_out'] += (int) ($attendance && $attendance->time_out === null);
            $summary['not_in'] += (int) ($scheduled && ! $attendance);
        }

        return $summary;
    }

    /** @return array{time_in: string, time_out: string|null} */
    private function times(Attendance $attendance): array
    {
        return [
            'time_in' => $attendance->time_in->format('Y-m-d H:i'),
            'time_out' => $attendance->time_out?->format('Y-m-d H:i'),
        ];
    }
}
