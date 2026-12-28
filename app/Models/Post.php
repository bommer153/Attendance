<?php

namespace App\Models;

use App\Enums\PostType;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

/**
 * An announcement, news item or event shown on the kiosk page and in the API.
 *
 * @property int $id
 * @property PostType $type
 * @property string $title
 * @property string $body
 * @property string|null $image path on the "local" disk
 * @property bool $is_pinned
 * @property CarbonImmutable $published_at
 * @property CarbonImmutable|null $expires_at
 * @property CarbonImmutable|null $starts_at
 * @property CarbonImmutable|null $ends_at
 * @property string|null $location
 * @property CarbonImmutable $updated_at
 */
#[Fillable(['type', 'title', 'body', 'image', 'is_pinned', 'published_at', 'expires_at', 'starts_at', 'ends_at', 'location'])]
class Post extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'type' => PostType::class,
            'is_pinned' => 'boolean',
            'published_at' => 'immutable_datetime',
            'expires_at' => 'immutable_datetime',
            'starts_at' => 'immutable_datetime',
            'ends_at' => 'immutable_datetime',
        ];
    }

    /**
     * Published, not expired, and not an event that is already over.
     * An event without an end time counts until the end of its day.
     *
     * @param  Builder<Post>  $query
     */
    #[Scope]
    protected function visible(Builder $query): void
    {
        $query->where('published_at', '<=', now())
            ->where(fn (Builder $q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->where(fn (Builder $q) => $q->whereNull('starts_at')
                ->orWhere('ends_at', '>', now())
                ->orWhere(fn (Builder $q) => $q->whereNull('ends_at')->where('starts_at', '>=', today())));
    }

    /**
     * What the public sees, pinned first, then newest.
     * shortcut: newest 50 only, add paging when the kiosk needs an archive.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public static function board(?string $type = null): Collection
    {
        return static::query()->visible()
            ->when($type, fn (Builder $query) => $query->where('type', $type))
            ->orderByDesc('is_pinned')->orderByDesc('published_at')->orderByDesc('id')
            ->limit(50)->get()->map->toCard()->toBase();
    }

    /** @return array<string, mixed> */
    public function toCard(): array
    {
        return [
            ...$this->only(['id', 'title', 'body', 'is_pinned', 'location']),
            'type' => $this->type->value,
            // The version makes browsers fetch a replaced picture.
            'image_url' => $this->image ? route('posts.image', [$this, 'v' => $this->updated_at->timestamp]) : null,
            'published_at' => $this->published_at->toIso8601String(),
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
        ];
    }
}
