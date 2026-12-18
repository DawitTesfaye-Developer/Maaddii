<?php

namespace App\Modules\Riders\Models;

use App\Modules\Identity\Models\User;
use App\Modules\Orders\Models\Order;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Rider extends Model
{
    protected $fillable = [
        'user_id', 'vehicle_type', 'employment_type', 'is_available',
        'is_approved', 'zone_id', 'rating', 'last_location_at',
    ];

    protected $casts = [
        'is_available' => 'boolean',
        'is_approved' => 'boolean',
        'rating' => 'decimal:2',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function activeOrders(): HasMany
    {
        return $this->hasMany(Order::class)
            ->whereIn('status', ['rider_assigned', 'picked_up']);
    }
}