<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['well_id', 'device_id', 'rule', 'severity', 'message', 'value', 'threshold', 'triggered_at', 'acknowledged_at', 'acknowledged_by', 'is_demo'])]
class Alert extends Model
{
    protected function casts(): array
    {
        return ['value' => 'float', 'threshold' => 'float', 'triggered_at' => 'datetime', 'acknowledged_at' => 'datetime', 'is_demo' => 'boolean'];
    }

    public function well(): BelongsTo
    {
        return $this->belongsTo(Well::class);
    }

    public function device(): BelongsTo
    {
        return $this->belongsTo(Device::class);
    }
}
