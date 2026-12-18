<?php

namespace App\Modules\Merchants\Models;

use App\Modules\Identity\Models\User;
use App\Modules\Orders\Models\Order;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Merchant extends Model
{
    protected $fillable = [
        'owner_user_id', 'name', 'slug', 'phone', 'license_number',
        'food_service_license', 'description', 'cover_image_url', 'zone_id',
        'is_open', 'is_active', 'commission_rate', 'min_order_amount', 'avg_prep_minutes',
    ];

    protected $casts = [
        'is_open' => 'boolean',
        'is_active' => 'boolean',
        'commission_rate' => 'decimal:2',
        'min_order_amount' => 'decimal:2',
    ];

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_user_id');
    }

    public function menuCategories(): HasMany
    {
        return $this->hasMany(MenuCategory::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}