<?php
namespace App\Modules\Notifications\Models;

use App\Modules\Identity\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PushToken extends Model
{
    protected $fillable = ['user_id', 'token', 'platform', 'last_seen_at'];
    protected $casts = ['last_seen_at' => 'datetime'];
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}