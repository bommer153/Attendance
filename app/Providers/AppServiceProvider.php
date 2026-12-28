<?php

namespace App\Providers;

use App\Enums\UserRole;
use App\Models\Employee;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureGates();
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    /**
     * Who may do what. Roles and the employees they cover are defined in UserRole.
     */
    protected function configureGates(): void
    {
        Gate::define('admin', fn (User $user) => $user->role === UserRole::Mis);
        Gate::define('manage-employees', fn (User $user) => in_array($user->role, [UserRole::Mis, UserRole::Hr], true));
        Gate::define('manage-posts', fn (User $user) => in_array($user->role, [UserRole::Mis, UserRole::Hr], true));
        Gate::define('manage-devices', fn (User $user) => in_array($user->role, [UserRole::Mis, UserRole::Device], true));
        Gate::define('view-attendance', fn (User $user) => $user->role->attendanceTypes() !== []);
        Gate::define('manage-attendance', fn (User $user, Employee $employee) => in_array($employee->employment_type, $user->role->attendanceTypes(), true));
        Gate::define('view-employee', fn (User $user, Employee $employee) => in_array($employee->employment_type, $user->role->visibleTypes(), true));
    }
}
