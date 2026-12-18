<?php
namespace App\Modules\Merchants\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MenuCategory extends Model
{
    protected $fillable = ['merchant_id', 'name', 'sort_order'];
    public function merchant(): BelongsTo { return $this->belongsTo(Merchant::class); }
    public function items(): HasMany { return $this->hasMany(MenuItem::class); }
}