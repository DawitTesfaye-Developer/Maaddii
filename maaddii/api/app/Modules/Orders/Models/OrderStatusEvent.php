<?php
namespace App\Modules\Orders\Models;

use Illuminate\Database\Eloquent\Model;

class OrderStatusEvent extends Model
{
    public $timestamps = false;
    protected $fillable = ['order_id', 'from_status', 'to_status', 'actor_type', 'actor_id', 'metadata'];
    protected $casts = ['metadata' => 'array', 'created_at' => 'datetime'];
}