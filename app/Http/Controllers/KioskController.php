<?php

namespace App\Http\Controllers;

use App\Services\RecordScan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KioskController extends Controller
{
    public function store(Request $request, RecordScan $recordScan): JsonResponse
    {
        $input = $request->validate([
            'qr_code' => ['required', 'string', 'max:255'],
            'photo' => ['required', 'image', 'mimes:jpg,jpeg', 'max:2048'],
        ]);

        ['status' => $status, 'attendance' => $attendance] = $recordScan->handle($input['qr_code'], $request->file('photo'));

        return response()->json([
            'status' => $status,
            'employee' => $attendance ? [
                'name' => $attendance->employee->first_name.' '.$attendance->employee->last_name,
                'position' => $attendance->employee->employment_type->label(),
                'department' => $attendance->employee->department,
            ] : null,
            'time_in' => $attendance?->time_in->format('g:i A'),
            'time_out' => $attendance?->time_out?->format('g:i A'),
            'worked' => $attendance?->minutes()['worked'],
        ]);
    }
}
