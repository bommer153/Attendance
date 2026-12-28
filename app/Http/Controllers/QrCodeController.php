<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class QrCodeController extends Controller
{
    /** Printable QR cards for the filtered employees, 30 cards per page. */
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'department' => ['nullable', 'string'],
        ]);

        return Inertia::render('qr-codes/index', [
            'filters' => $filters,
            'departments' => Employee::departments(),
            'employees' => Employee::query()->filter($filters)
                ->orderBy('last_name')->orderBy('first_name')->orderBy('id')
                ->paginate(30)->withQueryString()
                ->through(fn (Employee $employee) => [
                    'id' => $employee->id,
                    'name' => $employee->first_name.' '.$employee->last_name,
                    'department' => $employee->department,
                    'qr_svg' => $employee->qrSvg(),
                ]),
        ]);
    }
}
