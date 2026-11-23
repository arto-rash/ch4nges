<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['well_id', 'plugged_at', 'operator', 'leak_before_gph', 'leak_after_gph', 'verified_at', 'notes', 'is_demo'])]
class PluggingEvent extends Model
{
    protected function casts(): array
    {
        return ['plugged_at' => 'datetime', 'verified_at' => 'datetime', 'leak_before_gph' => 'float', 'leak_after_gph' => 'float', 'is_demo' => 'boolean'];
    }

    public function well(): BelongsTo
    {
        return $this->belongsTo(Well::class);
    }
}
