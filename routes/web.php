<?php

use App\Enums\UserRole;
use App\Http\Controllers\AllowedIpController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\DeviceController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\KioskController;
use App\Http\Controllers\LogController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\QrCodeController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\UserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// The kiosk has no login; RestrictIp limits it to allowed devices.
Route::get('/', [PostController::class, 'kiosk'])->name('home');
Route::post('scan', [KioskController::class, 'store'])->middleware('throttle:60,1')->name('scan');
Route::get('posts/{post}/image', [PostController::class, 'image'])->name('posts.image');

Route::middleware('auth')->group(function () {
    Route::get('dashboard', fn (Request $request) => to_route(
        $request->user()->role === UserRole::Device ? 'devices.index' : 'attendance.index',
    ))->name('dashboard');

    Route::middleware('can:view-attendance')->group(function () {
        Route::get('attendance', [AttendanceController::class, 'index'])->name('attendance.index');
        Route::get('attendance/export', [AttendanceController::class, 'export'])->name('attendance.export');
        Route::get('attendance/export-month', [AttendanceController::class, 'exportMonth'])->name('attendance.export-month');
        Route::get('attendance/{attendance}/photo/{type}', [AttendanceController::class, 'photo'])
            ->whereIn('type', ['in', 'out'])->name('attendance.photo');

        // Each of these also checks that the user's office handles the employee.
        Route::get('employees/{employee}/timesheet', [EmployeeController::class, 'timesheet'])->name('employees.timesheet');
        Route::put('employees/{employee}/attendance/{date}', [AttendanceController::class, 'update'])->name('attendance.update');
        Route::post('employees/{employee}/schedules', [ScheduleController::class, 'store'])->name('schedules.store');
        Route::delete('employees/{employee}/schedules/{effectiveFrom}', [ScheduleController::class, 'destroy'])->name('schedules.destroy');
    });

    Route::get('employees', [EmployeeController::class, 'index'])->name('employees.index');
    Route::get('employees/{employee}', [EmployeeController::class, 'show'])->name('employees.show');
    Route::get('employees/{employee}/photo', [EmployeeController::class, 'photo'])->name('employees.photo');

    Route::middleware('can:manage-employees')->group(function () {
        Route::post('employees', [EmployeeController::class, 'store'])->name('employees.store');
        Route::put('employees/{employee}', [EmployeeController::class, 'update'])->name('employees.update');
        Route::post('employees/{employee}/photo', [EmployeeController::class, 'updatePhoto'])->name('employees.photo.update');
    });

    Route::middleware('can:manage-devices')->group(function () {
        Route::get('devices', [DeviceController::class, 'index'])->name('devices.index');
        Route::get('devices/export', [DeviceController::class, 'export'])->name('devices.export');
        Route::post('employees/{employee}/devices', [DeviceController::class, 'store'])->name('devices.store');
        Route::patch('devices/{device}', [DeviceController::class, 'update'])->name('devices.update');
        Route::delete('devices/{device}', [DeviceController::class, 'destroy'])->name('devices.destroy');

        Route::get('qr-codes', [QrCodeController::class, 'index'])->name('qr-codes.index');
    });

    Route::resource('posts', PostController::class)->only(['index', 'store', 'update', 'destroy'])->middleware('can:manage-posts');

    Route::middleware('can:admin')->group(function () {
        Route::resource('users', UserController::class)->only(['index', 'store', 'update']);
        Route::resource('allowed-ips', AllowedIpController::class)->only(['index', 'store', 'destroy']);
        Route::get('logs', [LogController::class, 'index'])->name('logs.index');
    });
});

require __DIR__.'/settings.php';
