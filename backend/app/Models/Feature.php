<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Feature extends Model
{
    use HasTranslations;

    protected $fillable = [
        'translations','name', 'slug', 'icon', 'category'];

    public function properties(): BelongsToMany
    {
        return $this->belongsToMany(Property::class);
    }
}
