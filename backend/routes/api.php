<?php

use App\Http\Controllers\Api\Admin\AgencyController as AdminAgencyController;
use App\Http\Controllers\Api\Admin\AnalyticsController;
use App\Http\Controllers\Api\Admin\ModerationController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Dashboard\InquiryController as DashboardInquiryController;
use App\Http\Controllers\Api\Dashboard\PropertyController as DashboardPropertyController;
use App\Http\Controllers\Api\Dashboard\PropertyImageController;
use App\Http\Controllers\Api\Dashboard\StatsController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\InquiryController;
use App\Http\Controllers\Api\LookupController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\PropertyController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:6,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
});

Route::get('cities', [LookupController::class, 'cities']);
Route::get('features', [LookupController::class, 'features']);
Route::get('stats', [LookupController::class, 'stats']);

Route::get('properties', [PropertyController::class, 'index']);
Route::get('properties/map', [PropertyController::class, 'map']);
Route::get('properties/{slug}', [PropertyController::class, 'show']);
Route::get('properties/{slug}/similar', [PropertyController::class, 'similar']);

/*
|--------------------------------------------------------------------------
| Authenticated (any role)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('me', [AuthController::class, 'me']);

    // Contacting an agency / owner and requesting a visit needs an account.
    Route::post('properties/{property}/inquiries', [InquiryController::class, 'store'])
        ->whereNumber('property')
        ->middleware('throttle:inquiries');
    Route::match(['put', 'post'], 'user/profile', [ProfileController::class, 'update'])->middleware('throttle:20,1');

    Route::get('favorites', [FavoriteController::class, 'index']);
    Route::get('favorites/ids', [FavoriteController::class, 'ids']);
    Route::post('favorites/{property}', [FavoriteController::class, 'store']);
    Route::delete('favorites/{property}', [FavoriteController::class, 'destroy']);

    /*
    |----------------------------------------------------------------------
    | Owner / Agency dashboard
    |----------------------------------------------------------------------
    */
    Route::prefix('dashboard')->middleware('role:agency,owner,admin')->group(function () {
        Route::get('stats', StatsController::class);

        Route::apiResource('properties', DashboardPropertyController::class);
        Route::patch('properties/{property}/status', [DashboardPropertyController::class, 'updateStatus']);

        Route::post('properties/{property}/images', [PropertyImageController::class, 'store']);
        Route::patch('properties/{property}/images/reorder', [PropertyImageController::class, 'reorder']);
        Route::patch('properties/{property}/images/{image}/cover', [PropertyImageController::class, 'cover']);
        Route::delete('properties/{property}/images/{image}', [PropertyImageController::class, 'destroy']);

        Route::get('inquiries', [DashboardInquiryController::class, 'index']);
        Route::patch('inquiries/{inquiry}', [DashboardInquiryController::class, 'update']);
    });

    /*
    |----------------------------------------------------------------------
    | Admin
    |----------------------------------------------------------------------
    */
    Route::prefix('admin')->middleware('role:admin')->group(function () {
        Route::get('analytics', AnalyticsController::class);

        Route::get('listings', [ModerationController::class, 'index']);
        Route::post('listings/{property}/approve', [ModerationController::class, 'approve']);
        Route::post('listings/{property}/reject', [ModerationController::class, 'reject']);
        Route::post('listings/{property}/feature', [ModerationController::class, 'feature']);

        Route::get('users', [AdminUserController::class, 'index']);
        Route::post('users', [AdminUserController::class, 'store']);
        Route::match(['put', 'patch'], 'users/{user}', [AdminUserController::class, 'update']);
        Route::delete('users/{user}', [AdminUserController::class, 'destroy']);

        Route::get('agencies', [AdminAgencyController::class, 'index']);
        Route::patch('agencies/{agency}/verify', [AdminAgencyController::class, 'verify']);
    });
});
