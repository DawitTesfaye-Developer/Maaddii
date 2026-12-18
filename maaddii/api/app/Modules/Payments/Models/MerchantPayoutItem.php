<?php
namespace App\Modules\Payments\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MerchantPayoutItem extends Model
{
    protected $fillable = ['payout_id', 'ledger_entry_id', 'amount'];
    protected $casts = ['amount' => 'decimal:2'];

    public function payout(): BelongsTo      { return $this->belongsTo(MerchantPayout::class, 'payout_id'); }
    public function ledgerEntry(): BelongsTo { return $this->belongsTo(MerchantLedgerEntry::class); }
}