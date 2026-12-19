<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use App\Enums\ModerationAction;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ModerationLog extends Model
{
    use HasTranslations;

    public const UPDATED_AT = null;

    protected $fillable = [
        'translations','property_id', 'actor_id', 'action', 'note', 'created_at'];

    protected function casts(): array
    {
        return [
            'action' => ModerationAction::class,
            'created_at' => 'datetime',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
