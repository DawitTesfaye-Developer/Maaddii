<?php

namespace App\Modules\Identity\Models;

use App\Modules\Merchants\Models\Merchant;
use App\Modules\Riders\Models\Rider;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens;

    protected $fillable = ['name', 'email', 'phone', 'role', 'password'];
    protected $hidden = ['password', 'remember_token'];
    protected $casts = ['email_verified_at' => 'datetime', 'password' => 'hashed'];

    public function merchant(): HasOne
    {
        return $this->hasOne(Merchant::class, 'owner_user_id');
    }

    public function rider(): HasOne
    {
        return $this->hasOne(Rider::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }
}