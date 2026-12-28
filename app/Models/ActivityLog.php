<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;

/**
 * @property int $id
 * @property string $action
 * @property array<string, mixed>|null $details
 * @property Carbon $created_at
 * @property-read User|null $user
 * @property-read Employee|null $employee
 */
#[Fillable(['user_id', 'employee_id', 'action', 'details'])]
class ActivityLog extends Model
{
    public const UPDATED_AT = null;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['details' => 'array', 'created_at' => 'datetime'];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<Employee, $this> */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    /** @param  array<string, mixed>  $details */
    public static function record(string $action, ?Employee $employee = null, array $details = []): void
    {
        static::create([
            'user_id' => Auth::id(),
            'employee_id' => $employee?->id,
            'action' => $action,
            'details' => $details ?: null,
        ]);
    }

    /** @return array<string, mixed> */
    public function toRow(): array
    {
        return [
            'id' => $this->id,
            'user' => $this->user?->name,
            'employee' => $this->employee?->name,
            'action' => $this->action,
            'details' => $this->details,
            'created_at' => $this->created_at->format('M j, Y g:i A'),
        ];
    }
}
