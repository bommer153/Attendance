<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $ip_address
 */
#[Fillable(['ip_address', 'label'])]
class AllowedIp extends Model
{
    //
}
