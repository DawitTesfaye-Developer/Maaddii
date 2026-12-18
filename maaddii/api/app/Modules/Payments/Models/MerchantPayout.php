<?php
namespace App\Modules\Payments\Models;

use App\Modules\Merchants\Models\Merchant;
use App\Modules\Identity\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MerchantPayout extends Model
{
    protected $fillable = [
        'payout_number', 'merchant_id', 'period_start', 'period_end',
        'gross_amount', 'commission_amount', 'net_amount',
        'status', 'driver', 'reference', 'failure_reason',
        'created_by', 'approved_by', 'approved_at', 'paid_at',
    ];
    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'gross_amount' => 'decimal:2',
        'commission_amount' => 'decimal:2',
        'net_amount' => 'decimal:2',
        'approved_at' => 'datetime',
        'paid_at' => 'datetime',
    ];

    public function merchant(): BelongsTo { return $this->belongsTo(Merchant::class); }
    public function items(): HasMany      { return $this->hasMany(MerchantPayoutItem::class, 'payout_id'); }
    public function createdBy(): BelongsTo { return $this->belongsTo(User::class, 'created_by'); }
    public function approvedBy(): BelongsTo { return $this->belongsTo(User::class, 'approved_by'); }
}