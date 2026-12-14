<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;

class PropertyView extends Model
{
    public $timestamps = false;

    public $incrementing = false;

    protected $primaryKey = null;

    protected $fillable = ['property_id', 'viewed_on', 'views'];

    protected function casts(): array
    {
        return ['viewed_on' => 'date'];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /**
     * Atomic per-day counter (INSERT … ON DUPLICATE KEY UPDATE on MySQL).
     */
    public static function record(Property $property): void
    {
        DB::table('property_views')->upsert(
            [['property_id' => $property->id, 'viewed_on' => now()->toDateString(), 'views' => 1]],
            ['property_id', 'viewed_on'],
            ['views' => DB::raw('property_views.views + 1')],
        );

        $property->newQuery()->whereKey($property->id)->increment('views_count');
    }
}
