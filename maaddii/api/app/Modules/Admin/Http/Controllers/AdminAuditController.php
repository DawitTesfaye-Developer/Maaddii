<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Admin\Models\AdminAction;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class AdminAuditController extends Controller
{
    public function index(Request $request)
    {
        $q = AdminAction::with('actor:id,name,phone');

        if ($a = $request->query('action')) {
            $q->where('action', 'like', "{$a}%");
        }
        if ($t = $request->query('target_type')) {
            $q->where('target_type', $t);
        }
        if ($f = $request->query('actor_id')) {
            $q->where('actor_id', $f);
        }
        if ($from = $request->query('from')) {
            $q->where('created_at', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $q->where('created_at', '<=', $to);
        }

        return $q->orderByDesc('created_at')->paginate(50)->withQueryString();
    }
}