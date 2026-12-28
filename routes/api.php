<?php

use App\Http\Controllers\PostController;
use Illuminate\Support\Facades\Route;

// No login, but RestrictIp still limits this to allowed devices.
Route::get('posts', [PostController::class, 'api'])->middleware('throttle:120,1')->name('api.posts');
