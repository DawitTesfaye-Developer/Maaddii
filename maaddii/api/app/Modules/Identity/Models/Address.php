<?php
namespace App\Modules\Identity\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Address extends Model
{
    protected $fillable = [
        'user_id', 'label', 'is_default', 'edas_address_id',
        'formatted_address', 'landmark', 'delivery_notes', 'zone_id',
    ];
    protected $casts = ['is_default' => 'boolean'];
    protected $hidden = ['location'];

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}