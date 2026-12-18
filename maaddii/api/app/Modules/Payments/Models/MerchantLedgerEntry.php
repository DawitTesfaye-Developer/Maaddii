<?php
namespace App\Modules\Payments\Models;

use App\Modules\Merchants\Models\Merchant;
use App\Modules\Orders\Models\Order;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MerchantLedgerEntry extends Model
{
    protected $fillable = [
        'merchant_id', 'order_id', 'type', 'beneficiary_type', 'beneficiary_id',
        'amount', 'currency', 'description', 'payout_id', 'paid_at',
    ];
    protected $casts = [
        'amount' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function merchant(): BelongsTo { return $this->belongsTo(Merchant::class); }
    public function order(): BelongsTo    { return $this->belongsTo(Order::class); }
    public function payout(): BelongsTo   { return $this->belongsTo(MerchantPayout::class, 'payout_id'); }

    public function scopeForMerchant($q, int $merchantId) { return $q->where('merchant_id', $merchantId); }
    public function scopeUnpaid($q)                       { return $q->whereNull('paid_at'); }
    public function scopeNotInPayout($q)                  { return $q->whereNull('payout_id'); }
}