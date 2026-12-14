<?php

namespace App\Services;

use App\Enums\ModerationStatus;
use App\Models\Agency;
use App\Models\Inquiry;
use App\Models\Property;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class AnalyticsService
{
    /**
     * Platform-wide KPIs for the admin panel (cached for 5 minutes).
     */
    public function platform(int $days = 30): array
    {
        return Cache::remember("analytics.platform.{$days}", 300, function () use ($days) {
            $from = now()->subDays($days - 1)->startOfDay();

            return [
                'kpis' => [
                    'listings_live' => Property::published()->count(),
                    'listings_pending' => Property::where('moderation_status', ModerationStatus::Pending)->count(),
                    'users_total' => User::count(),
                    'agencies_total' => Agency::count(),
                    'inquiries_period' => Inquiry::where('created_at', '>=', $from)->count(),
                    'views_period' => (int) DB::table('property_views')->where('viewed_on', '>=', $from->toDateString())->sum('views'),
                ],
                'views_series' => $this->viewsSeries($from, $days),
                'inquiries_series' => $this->countSeries(Inquiry::query(), $from, $days),
                'listings_series' => $this->countSeries(Property::query(), $from, $days),
                'by_type' => Property::published()
                    ->select('property_type', DB::raw('COUNT(*) as total'))
                    ->groupBy('property_type')->pluck('total', 'property_type'),
                'by_city' => Property::published()
                    ->join('cities', 'cities.id', '=', 'properties.city_id')
                    ->select('cities.slug', DB::raw('COUNT(*) as total'))
                    ->groupBy('cities.slug')->orderByDesc('total')->limit(8)
                    ->pluck('total', 'cities.slug'),
                'by_moderation' => Property::query()
                    ->select('moderation_status', DB::raw('COUNT(*) as total'))
                    ->groupBy('moderation_status')->pluck('total', 'moderation_status'),
            ];
        });
    }

    /**
     * Metrics for an owner/agency dashboard, scoped to the listings they manage.
     */
    public function forUser(User $user, int $days = 30): array
    {
        $propertyIds = $this->managedPropertyIds($user);
        $from = now()->subDays($days - 1)->startOfDay();

        $properties = Property::whereIn('id', $propertyIds);

        return [
            'kpis' => [
                'listings_total' => (clone $properties)->count(),
                'listings_live' => (clone $properties)->published()->count(),
                'listings_pending' => (clone $properties)->where('moderation_status', ModerationStatus::Pending)->count(),
                'inquiries_new' => Inquiry::whereIn('property_id', $propertyIds)->where('status', 'new')->count(),
                'inquiries_period' => Inquiry::whereIn('property_id', $propertyIds)->where('created_at', '>=', $from)->count(),
                'views_period' => (int) DB::table('property_views')
                    ->whereIn('property_id', $propertyIds)
                    ->where('viewed_on', '>=', $from->toDateString())->sum('views'),
                'favorites_total' => DB::table('favorites')->whereIn('property_id', $propertyIds)->count(),
            ],
            'views_series' => $this->viewsSeries($from, $days, $propertyIds),
            'inquiries_series' => $this->countSeries(Inquiry::whereIn('property_id', $propertyIds), $from, $days),
            'top_listings' => (clone $properties)->published()
                ->with('coverImage')->withCount('inquiries')
                ->orderByDesc('views_count')->limit(5)->get()
                ->map(fn (Property $p) => [
                    'id' => $p->id, 'slug' => $p->slug, 'title' => $p->localized('title'),
                    'views' => $p->views_count, 'inquiries' => $p->inquiries_count,
                    'thumb' => $p->coverImage?->url('thumb'),
                ]),
        ];
    }

    public function managedPropertyIds(User $user): array
    {
        $agencyId = $user->ownedAgency?->id;

        return Property::query()
            ->where('user_id', $user->id)
            ->when($agencyId, fn (Builder $q) => $q->orWhere('agency_id', $agencyId))
            ->pluck('id')->all();
    }

    private function viewsSeries(Carbon $from, int $days, ?array $propertyIds = null): array
    {
        $rows = DB::table('property_views')
            ->where('viewed_on', '>=', $from->toDateString())
            ->when($propertyIds !== null, fn ($q) => $q->whereIn('property_id', $propertyIds))
            ->groupBy('viewed_on')
            ->selectRaw('viewed_on as day, SUM(views) as total')
            ->pluck('total', 'day');

        return $this->fillDays($rows->all(), $from, $days);
    }

    private function countSeries(Builder $query, Carbon $from, int $days): array
    {
        $rows = $query->where('created_at', '>=', $from)
            ->selectRaw('DATE(created_at) as day, COUNT(*) as total')
            ->groupBy('day')
            ->pluck('total', 'day');

        return $this->fillDays($rows->all(), $from, $days);
    }

    private function fillDays(array $values, Carbon $from, int $days): array
    {
        $series = [];
        for ($i = 0; $i < $days; $i++) {
            $day = $from->copy()->addDays($i)->toDateString();
            $series[] = ['date' => $day, 'value' => (int) ($values[$day] ?? 0)];
        }

        return $series;
    }
}
