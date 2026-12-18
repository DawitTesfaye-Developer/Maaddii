<?php
namespace App\Modules\Admin\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Queue;

class AdminHealthController extends Controller
{
    public function show(Request $request)
    {
        $checks = [];

        // Database
        try {
            $start = microtime(true);
            DB::select('SELECT 1');
            $checks['database'] = [
                'ok' => true,
                'ms' => round((microtime(true) - $start) * 1000, 2),
            ];
        } catch (\Throwable $e) {
            $checks['database'] = ['ok' => false, 'error' => $e->getMessage()];
        }

        // Redis
        try {
            $start = microtime(true);
            Redis::ping();
            $checks['redis'] = [
                'ok' => true,
                'ms' => round((microtime(true) - $start) * 1000, 2),
            ];
        } catch (\Throwable $e) {
            $checks['redis'] = ['ok' => false, 'error' => $e->getMessage()];
        }

        // Queue
        try {
            $checks['queue'] = [
                'ok' => true,
                'pending' => Queue::size('default'),
                'failed' => DB::table('failed_jobs')->count(),
            ];
        } catch (\Throwable $e) {
            $checks['queue'] = ['ok' => false, 'error' => $e->getMessage()];
        }

        // Rider cache
        try {
            $checks['riders_available_in_redis'] = Redis::zcard('riders:available');
        } catch (\Throwable $e) {
            $checks['riders_available_in_redis'] = 0;
        }

        $checks['app'] = [
            'env' => app()->environment(),
            'php' => PHP_VERSION,
            'laravel' => app()->version(),
            'time' => now()->toIso8601String(),
        ];

        return response()->json($checks);
    }
}