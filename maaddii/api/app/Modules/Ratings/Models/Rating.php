<?php
namespace App\Modules\Ratings\Models;

use App\Modules\Identity\Models\User;
use App\Modules\Orders\Models\Order;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Rating extends Model
{
    protected $fillable = ['order_id', 'rater_id', 'target_type', 'target_id', 'stars', 'comment'];
    protected $casts = ['stars' => 'integer'];

    public function order(): BelongsTo { return $this->belongsTo(Order::class); }
    public function rater(): BelongsTo { return $this->belongsTo(User::class, 'rater_id'); }
}