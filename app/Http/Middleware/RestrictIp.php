<?php

namespace App\Http\Middleware;

use App\Models\AccessLog;
use App\Models\AllowedIp;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpFoundation\Response;

class RestrictIp
{
    /**
     * Only allowed IPs may use the system. The server itself always can, so MIS can never be locked out.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $ip = (string) $request->ip();

        if (in_array($ip, ['127.0.0.1', '::1'], true) || AllowedIp::where('ip_address', $ip)->exists()) {
            return $next($request);
        }

        // One row per minute per IP, so a blocked device cannot flood the log.
        RateLimiter::attempt("denied:{$ip}", 1, fn () => AccessLog::create([
            'ip_address' => $ip,
            'url' => $request->fullUrl(),
            'user_agent' => $request->userAgent(),
        ]));

        abort(403, 'This device is not allowed to use the attendance system.');
    }
}
