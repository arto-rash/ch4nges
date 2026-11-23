<?php

use App\Http\Controllers\Api\AlertController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DeviceController;
use App\Http\Controllers\Api\ImpactController;
use App\Http\Controllers\Api\SheetController;
use App\Http\Controllers\Api\VisitController;
use App\Http\Controllers\Api\WellController;
use Illuminate\Support\Facades\Route;

// Images are loaded by <img> and MapLibre, which cannot send a bearer token.
// They show public map data only.
Route::get('sheets/{sheet}/image', [SheetController::class, 'image']);
Route::get('wells/{well}/crop', [WellController::class, 'crop']);

// Sentinel nodes post here with their own device token.
Route::post('ingest', [DeviceController::class, 'ingest'])->middleware('throttle:600,1');

Route::middleware('throttle:10,1')->group(function () {
    Route::post('auth/login', [AuthController::class, 'login']);
    Route::post('auth/demo', [AuthController::class, 'demoLogin']);
});
Route::get('auth/demo', [AuthController::class, 'demoAccounts']);
Route::get('headline', [ImpactController::class, 'headline']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);

    Route::get('regions', [SheetController::class, 'regions']);
    Route::get('sheets', [SheetController::class, 'index']);
    Route::get('sheets/{sheet}', [SheetController::class, 'show']);
    Route::post('sheets/{sheet}/detect', [SheetController::class, 'detect'])->middleware('throttle:20,1');

    Route::get('wells', [WellController::class, 'index']);
    Route::get('wells/search', [WellController::class, 'search']);
    Route::get('wells/urgent', [WellController::class, 'urgent']);
    Route::get('wells/{well}', [WellController::class, 'show']);
    Route::post('wells/{well}/status', [WellController::class, 'updateStatus']);
    Route::post('wells/{well}/visits', [VisitController::class, 'store']);

    Route::get('field/worklist', [VisitController::class, 'worklist']);
    Route::post('field/preview', [VisitController::class, 'preview']);
    Route::get('visits/{visit}/photo', [VisitController::class, 'photo']);

    Route::get('devices', [DeviceController::class, 'index']);
    Route::get('devices/{device}', [DeviceController::class, 'show']);
    Route::get('devices/{device}/readings', [DeviceController::class, 'readings']);

    Route::get('alerts', [AlertController::class, 'index']);
    Route::post('alerts/{alert}/ack', [AlertController::class, 'acknowledge']);

    Route::get('impact', [ImpactController::class, 'summary']);
    Route::get('export/inventory.csv', [ImpactController::class, 'csv']);
    Route::get('export/inventory.geojson', [ImpactController::class, 'geojson']);
});
