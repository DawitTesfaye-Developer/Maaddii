<?php
namespace App\Modules\Orders\Models;

use App\Modules\Identity\Models\User;
use App\Modules\Merchants\Models\Merchant;
use App\Modules\Riders\Models\Rider;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'order_number', 'customer_id', 'merchant_id', 'rider_id', 'zone_id',
        'status', 'subtotal', 'delivery_fee', 'service_fee', 'discount', 'total',
        'payment_method', 'payment_status', 'delivery_address_snapshot',
        'confirmed_at', 'delivered_at', 'cancelled_at', 'cancellation_reason',
    ];
    protected $casts = [
        'delivery_address_snapshot' => 'array',
        'confirmed_at' => 'datetime', 'delivered_at' => 'datetime', 'cancelled_at' => 'datetime',
    ];

    public function customer(): BelongsTo { return $this->belongsTo(User::class, 'customer_id'); }
    public function merchant(): BelongsTo { return $this->belongsTo(Merchant::class); }
    public function rider(): BelongsTo { return $this->belongsTo(Rider::class); }
    public function items(): HasMany { return $this->hasMany(OrderItem::class); }
    public function statusEvents(): HasMany { return $this->hasMany(OrderStatusEvent::class); }
    public function payments(): HasMany { return $this->hasMany(\App\Modules\Payments\Models\Payment::class); }
}