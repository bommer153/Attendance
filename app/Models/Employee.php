<?php

namespace App\Models;

use App\Enums\EmploymentType;
use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Carbon\CarbonInterface;
use Database\Factories\EmployeeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $qr_code
 * @property string $first_name
 * @property string|null $middle_name
 * @property string $last_name
 * @property EmploymentType $employment_type
 * @property string $department
 * @property string|null $photo
 * @property-read string $name
 * @property-read Collection<int, Schedule> $schedules
 * @property-read Collection<int, Device> $devices
 * @property-read Collection<int, Attendance> $attendances
 */
#[Fillable(['qr_code', 'first_name', 'middle_name', 'last_name', 'employment_type', 'department'])]
class Employee extends Model
{
    /** @use HasFactory<EmployeeFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['employment_type' => EmploymentType::class];
    }

    /** @return Attribute<non-falsy-string, never> */
    protected function name(): Attribute
    {
        return Attribute::get(fn (): string => "{$this->last_name}, {$this->first_name}");
    }

    /** @return HasMany<Attendance, $this> */
    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }

    /** @return HasMany<Device, $this> */
    public function devices(): HasMany
    {
        return $this->hasMany(Device::class);
    }

    /** @return HasMany<Schedule, $this> */
    public function schedules(): HasMany
    {
        return $this->hasMany(Schedule::class)->orderBy('effective_from')->orderBy('day')->orderBy('time_in');
    }

    /**
     * Apply the search / employment type / department filters shared by the list pages.
     *
     * @param  Builder<Employee>  $query
     * @param  array<string, mixed>  $filters
     */
    public function scopeFilter(Builder $query, array $filters): void
    {
        $query
            ->when($filters['search'] ?? null, function (Builder $query, string $search) {
                // Every word must match, so "Juan Cruz" and "Cruz, Juan" both work.
                foreach (preg_split('/[\s,]+/', $search, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $word) {
                    $query->where(fn (Builder $q) => $q
                        ->whereLike('first_name', "%{$word}%")
                        ->orWhereLike('last_name', "%{$word}%")
                        ->orWhere('qr_code', $word)
                        ->orWhereHas('devices', fn (Builder $d) => $d->whereLike('mac_address', "%{$word}%")));
                }
            })
            ->when($filters['type'] ?? null, fn (Builder $query, string $type) => $query->where('employment_type', $type))
            ->when($filters['department'] ?? null, fn (Builder $query, string $department) => $query->where('department', $department));
    }

    /**
     * Scheduled start and end of the given day, or null when there is no schedule.
     *
     * @return array{start: CarbonInterface, end: CarbonInterface}|null
     */
    public function shiftOn(CarbonInterface $date): ?array
    {
        $effective = $this->schedules->where('effective_from', '<=', $date->toDateString())->max('effective_from');
        $blocks = $this->schedules->where('effective_from', $effective)->where('day', $date->dayOfWeekIso);

        return $blocks->isEmpty() ? null : [
            'start' => $date->setTimeFromTimeString($blocks->min('time_in')),
            'end' => $date->setTimeFromTimeString($blocks->max('time_out')),
        ];
    }

    public function qrSvg(): string
    {
        $writer = new Writer(new ImageRenderer(new RendererStyle(200, 1), new SvgImageBackEnd));

        // Level H stays readable with the TCU logo over the centre.
        $svg = $writer->writeString($this->qr_code, ecLevel: ErrorCorrectionLevel::H());

        return substr($svg, (int) strpos($svg, '<svg'));
    }

    /** @return list<string> */
    public static function departments(): array
    {
        return array_values(static::query()->distinct()->orderBy('department')->pluck('department')->all());
    }
}
