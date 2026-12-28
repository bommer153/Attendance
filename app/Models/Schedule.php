<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $employee_id
 * @property string $effective_from
 * @property int $day
 * @property string $time_in
 * @property string $time_out
 */
#[Fillable(['employee_id', 'effective_from', 'day', 'time_in', 'time_out'])]
class Schedule extends Model
{
    //
}
