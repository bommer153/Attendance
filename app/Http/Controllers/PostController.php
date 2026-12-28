<?php

namespace App\Http\Controllers;

use App\Enums\PostType;
use App\Models\ActivityLog;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PostController extends Controller
{
    public function kiosk(): Response
    {
        return Inertia::render('kiosk', ['posts' => Post::board()]);
    }

    /** Public API: everything visible right now. Also keeps open kiosks up to date. */
    public function api(Request $request): JsonResponse
    {
        $input = $request->validate(['type' => ['nullable', Rule::enum(PostType::class)]]);

        return response()->json(['data' => Post::board($input['type'] ?? null)]);
    }

    public function image(Post $post): StreamedResponse
    {
        abort_unless(Gate::allows('manage-posts') || Post::query()->visible()->whereKey($post->id)->exists(), 404);
        abort_unless($post->image && Storage::disk('local')->exists($post->image), 404);

        return Storage::disk('local')->response($post->image, headers: ['Cache-Control' => 'private, max-age=86400']);
    }

    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'type' => ['nullable', Rule::enum(PostType::class)],
        ]);
        $visible = Post::query()->visible()->pluck('id')->flip();

        return Inertia::render('posts/index', [
            'filters' => $filters,
            'types' => PostType::options(),
            'posts' => Post::query()
                ->when($filters['type'] ?? null, fn ($query, $type) => $query->where('type', $type))
                ->when($filters['search'] ?? null, fn ($query, $search) => $query->whereLike('title', "%{$search}%"))
                ->orderByDesc('is_pinned')->orderByDesc('published_at')->orderByDesc('id')
                ->paginate(20)->withQueryString()
                ->through(fn (Post $post) => [
                    ...$post->toCard(),
                    'expires_at' => $post->expires_at?->toIso8601String(),
                    'status' => match (true) {
                        $visible->has($post->id) => 'showing',
                        $post->published_at->isFuture() => 'scheduled',
                        default => 'ended',
                    },
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $post = Post::create([...$this->input($request), 'image' => $this->storeImage($request)]);
        ActivityLog::record("Added {$post->type->value}", details: ['title' => $post->title]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$post->type->label()} added."]);

        return back();
    }

    public function update(Request $request, Post $post): RedirectResponse
    {
        $input = $this->input($request);
        $old = $post->image;
        $image = $this->storeImage($request) ?? ($request->boolean('remove_image') ? null : $old);

        $post->update([...$input, 'image' => $image]);
        if ($old && $old !== $image) {
            Storage::disk('local')->delete($old);
        }
        ActivityLog::record("Updated {$post->type->value}", details: ['title' => $post->title]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$post->type->label()} updated."]);

        return back();
    }

    public function destroy(Post $post): RedirectResponse
    {
        $post->delete();
        if ($post->image) {
            Storage::disk('local')->delete($post->image);
        }
        ActivityLog::record("Deleted {$post->type->value}", details: ['title' => $post->title]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$post->type->label()} deleted."]);

        return back();
    }

    /** @return array<string, mixed> */
    private function input(Request $request): array
    {
        if (! $request->filled('published_at')) {
            $request->merge(['published_at' => now()->format('Y-m-d\TH:i')]);
        }

        $input = $request->validate([
            'type' => ['required', Rule::enum(PostType::class)],
            'title' => ['required', 'string', 'max:150'],
            'body' => ['required', 'string', 'max:5000'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'is_pinned' => ['boolean'],
            'published_at' => ['required', 'date_format:Y-m-d\TH:i'],
            'expires_at' => ['nullable', 'date_format:Y-m-d\TH:i', 'after:published_at'],
            'starts_at' => ['exclude_unless:type,event', 'required', 'date_format:Y-m-d\TH:i'],
            'ends_at' => ['exclude_unless:type,event', 'nullable', 'date_format:Y-m-d\TH:i', 'after:starts_at'],
            'location' => ['exclude_unless:type,event', 'nullable', 'string', 'max:255'],
        ], [], [
            'published_at' => 'show from', 'expires_at' => 'show until', 'starts_at' => 'start', 'ends_at' => 'end',
        ]);
        unset($input['image']);

        // An unticked box is not sent, and an event changed to news must lose its event fields.
        return [
            'is_pinned' => false, 'expires_at' => null, 'starts_at' => null, 'ends_at' => null, 'location' => null,
            ...$input,
        ];
    }

    private function storeImage(Request $request): ?string
    {
        if (! $request->hasFile('image')) {
            return null;
        }

        $path = $request->file('image')->store('posts', 'local');
        abort_if($path === false, 500, 'The picture could not be saved.');

        return $path;
    }
}
