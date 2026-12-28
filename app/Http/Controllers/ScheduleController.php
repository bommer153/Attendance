<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Employee;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class ScheduleController extends Controller
{
    /** Save the weekly schedule that starts on effective_from, replacing one with the same date. */
    public function store(Request $request, Employee $employee): RedirectResponse
    {
        Gate::authorize('manage-attendance', $employee);

        $input = $request->validate([
            'effective_from' => ['required', 'date_format:Y-m-d'],
            'blocks' => ['required', 'array', 'min:1', 'max:50'],
            'blocks.*.day' => ['required', 'integer', 'between:1,7'],
            'blocks.*.time_in' => ['required', 'date_format:H:i'],
            'blocks.*.time_out' => ['required', 'date_format:H:i', 'after:blocks.*.time_in'],
        ], [], [
            'blocks.*.day' => 'day',
            'blocks.*.time_in' => 'start time',
            'blocks.*.time_out' => 'end time',
        ]);

        DB::transaction(function () use ($employee, $input) {
            $employee->schedules()->where('effective_from', $input['effective_from'])->delete();
            $employee->schedules()->createMany(array_map(
                fn (array $block) => [...$block, 'effective_from' => $input['effective_from']],
                $input['blocks'],
            ));
            ActivityLog::record('Saved schedule', $employee, $input);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Schedule saved.']);

        return back();
    }

    public function destroy(Employee $employee, string $effectiveFrom): RedirectResponse
    {
        Gate::authorize('manage-attendance', $employee);

        DB::transaction(function () use ($employee, $effectiveFrom) {
            $blocks = $employee->schedules()->where('effective_from', $effectiveFrom);
            $removed = (clone $blocks)->get(['day', 'time_in', 'time_out'])->toArray();
            abort_if($removed === [], 404);

            $blocks->delete();
            ActivityLog::record('Deleted schedule', $employee, ['effective_from' => $effectiveFrom, 'blocks' => $removed]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Schedule deleted.']);

        return back();
    }
}
