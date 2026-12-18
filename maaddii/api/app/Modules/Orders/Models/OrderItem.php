<?php
namespace App\Modules\Orders\Models;

use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    protected $fillable = ['order_id', 'menu_item_id', 'name_snapshot', 'unit_price', 'quantity', 'line_total'];
}