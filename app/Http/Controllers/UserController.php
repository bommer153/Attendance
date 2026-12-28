<?php

namespace App\Http\Controllers;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    use PasswordValidationRules, ProfileValidationRules;

    public function index(): Response
    {
        return Inertia::render('users/index', [
            'users' => User::orderBy('name')->get()->map(fn (User $user) => [
                ...$user->only(['id', 'name', 'username', 'role']),
                'role_label' => $user->role->label(),
            ]),
            'roles' => UserRole::options(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = User::create($request->validate([
            ...$this->profileRules(),
            'role' => ['required', Rule::enum(UserRole::class)],
            'password' => $this->passwordRules(),
        ]));
        ActivityLog::record('Added user', details: ['username' => $user->username, 'role' => $user->role->value]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'User added.']);

        return back();
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $input = $request->validate([
            ...$this->profileRules($user->id),
            // Nobody can change their own role, so there is always at least one MIS user.
            'role' => ['required', $request->user()->is($user) ? Rule::in([$user->role->value]) : Rule::enum(UserRole::class)],
            'password' => ['nullable', ...array_slice($this->passwordRules(), 1)],
        ]);
        $passwordChanged = filled($input['password'] ?? null);
        if (! $passwordChanged) {
            unset($input['password']);
        }

        $user->update($input);
        ActivityLog::record('Updated user', details: [
            'username' => $user->username, 'role' => $user->role->value, 'password_changed' => $passwordChanged,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'User updated.']);

        return back();
    }
}
