<?php
namespace App\Modules\Admin\Models;

use App\Modules\Identity\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdminAction extends Model
{
    public $timestamps = false;
    protected $fillable = [
        'actor_id', 'action', 'target_type', 'target_id',
        'reason', 'before', 'after', 'ip', 'user_agent',
    ];
    protected $casts = ['before' => 'array', 'after' => 'array', 'created_at' => 'datetime'];

    public function actor(): BelongsTo { return $this->belongsTo(User::class, 'actor_id'); }
}