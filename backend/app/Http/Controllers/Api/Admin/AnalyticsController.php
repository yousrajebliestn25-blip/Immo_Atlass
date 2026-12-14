<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\AnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    public function __invoke(Request $request, AnalyticsService $analytics): JsonResponse
    {
        $validated = $request->validate(['days' => ['nullable', 'integer', 'in:7,30,90']]);

        return response()->json(['data' => $analytics->platform((int) ($validated['days'] ?? 30))]);
    }
}
