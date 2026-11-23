<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['serial', 'well_id', 'scenario', 'status', 'link', 'battery_pct', 'firmware', 'installed_at', 'last_seen_at', 'token_hash', 'is_demo'])]
#[Hidden(['token_hash'])]
class Device extends Model
{
    protected function casts(): array
    {
        return ['installed_at' => 'datetime', 'last_seen_at' => 'datetime', 'is_demo' => 'boolean'];
    }

    public function getRouteKeyName(): string
    {
        return 'serial';
    }

    public function well(): BelongsTo
    {
        return $this->belongsTo(Well::class);
    }

    public function readings(): HasMany
    {
        return $this->hasMany(Reading::class);
    }
}
