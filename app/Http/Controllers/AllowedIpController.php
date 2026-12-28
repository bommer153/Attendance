<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\AllowedIp;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AllowedIpController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('allowed-ips/index', [
            'ips' => AllowedIp::orderBy('label')->orderBy('ip_address')->get(['id', 'ip_address', 'label']),
            'currentIp' => $request->ip(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $ip = AllowedIp::create($request->validate([
            'ip_address' => ['required', 'ip', 'unique:allowed_ips'],
            'label' => ['required', 'string', 'max:255'],
        ]));
        ActivityLog::record('Allowed IP', details: $ip->only(['ip_address', 'label']));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'IP address allowed.']);

        return back();
    }

    public function destroy(Request $request, AllowedIp $allowedIp): RedirectResponse
    {
        if ($allowedIp->ip_address === $request->ip()) {
            throw ValidationException::withMessages(['ip' => 'You are using this IP address right now, so removing it would lock you out.']);
        }

        $allowedIp->delete();
        ActivityLog::record('Removed IP', details: $allowedIp->only(['ip_address', 'label']));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'IP address removed.']);

        return back();
    }
}
