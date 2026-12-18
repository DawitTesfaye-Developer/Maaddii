<?php

namespace App\Modules\Payments\Models;

use App\Modules\Orders\Models\Order;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    protected $fillable = [
        'order_id', 
        'gateway', 
        'gateway_reference', 
        'idempotency_key',
        'amount', 
        'currency', 
        'status', 
        'gateway_response',
    ];
    
    protected $casts = [
        'gateway_response' => 'array', 
        'amount' => 'decimal:2'
    ];

    public function order(): BelongsTo 
    { 
        return $this->belongsTo(Order::class); 
    }
}
