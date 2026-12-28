<?php

namespace App\Console\Commands;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

#[Signature('user:create-mis {username} {name}')]
#[Description('Create the first MIS (administrator) account')]
class CreateMisUser extends Command
{
    use PasswordValidationRules, ProfileValidationRules;

    public function handle(): int
    {
        $input = [
            'username' => $this->argument('username'),
            'name' => $this->argument('name'),
            'password' => $this->secret('Password'),
            'password_confirmation' => $this->secret('Repeat password'),
        ];
        $validator = Validator::make($input, [...$this->profileRules(), 'password' => $this->passwordRules()]);

        if ($validator->fails()) {
            array_map($this->error(...), $validator->errors()->all());

            return self::FAILURE;
        }

        User::create([...$validator->validated(), 'role' => UserRole::Mis]);
        $this->info('MIS user created.');

        return self::SUCCESS;
    }
}
