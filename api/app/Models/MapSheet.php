<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['slug', 'region_id', 'name', 'year', 'scale', 'bounds', 'image_path', 'width', 'height', 'source_url', 'licence', 'metrics'])]
class MapSheet extends Model
{
    protected function casts(): array
    {
        return ['bounds' => 'array', 'metrics' => 'array'];
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function region(): BelongsTo
    {
        return $this->belongsTo(Region::class);
    }

    public function wells(): HasMany
    {
        return $this->hasMany(Well::class);
    }
}
