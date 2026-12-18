<?php
namespace App\Modules\Promotions\Models;

use Illuminate\Database\Eloquent\Model;

class Promotion extends Model
{
    protected $fillable = [
        'code', 'description', 'type', 'value', 'min_order_amount',
        'max_discount', 'expires_at', 'usage_limit', 'usage_count', 'is_active',
    ];
    protected $casts = [
        'value' => 'decimal:2',
        'min_order_amount' => 'decimal:2',
        'max_discount' => 'decimal:2',
        'expires_at' => 'datetime',
        'is_active' => 'boolean',
    ];

    public function scopeActive($q)
    {
        return $q->where('is_active', true)
                 ->where(fn ($w) => $w->whereNull('expires_at')->orWhere('expires_at', '>', now()))
                 ->where(fn ($w) => $w->whereNull('usage_limit')->orWhereRaw('usage_count < usage_limit'));
    }
}