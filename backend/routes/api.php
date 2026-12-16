<?php

use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'service' => 'pos-backend',
        'timestamp' => now()->toIso8601String(),
    ]);
});
