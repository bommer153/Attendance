<?php

namespace App\Http\Controllers;

use App\Models\AccessLog;
use App\Models\ActivityLog;
use Inertia\Inertia;
use Inertia\Response;

class LogController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('logs/index', [
            'activity' => ActivityLog::with(['user', 'employee'])->latest('id')
                ->paginate(50, pageName: 'activity')->withQueryString()
                ->through(fn (ActivityLog $log) => $log->toRow()),
            'denied' => AccessLog::latest('id')
                ->paginate(20, ['id', 'ip_address', 'url', 'user_agent', 'created_at'], 'denied')->withQueryString()
                ->through(fn (AccessLog $log) => [
                    ...$log->only(['id', 'ip_address', 'url', 'user_agent']),
                    'created_at' => $log->created_at->format('M j, Y g:i A'),
                ]),
        ]);
    }
}
