<?php

namespace App\Modules\Admin\Services;

use App\Modules\Admin\Models\AdminAction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AdminActionLogger
{
    public function log(
        Request $request,
        string $action,
        string $targetType,
        int $targetId,
        ?string $reason = null,
        array $before = [],
        array $after = [],
    ): AdminAction {
        $row = AdminAction::create([
            'actor_id'    => $request->user()->id,
            'action'      => $action,
            'target_type' => $targetType,
            'target_id'   => $targetId,
            'reason'      => $reason,
            'before'      => $before ?: null,
            'after'       => $after ?: null,
            'ip'          => $request->ip(),
            'user_agent'  => substr((string) $request->userAgent(), 0, 255),
        ]);

        Log::info('admin.action', [
            'id'     => $row->id,
            'actor'  => $request->user()->id,
            'action' => $action,
            'target' => "{$targetType}:{$targetId}",
        ]);

        return $row;
    }
}