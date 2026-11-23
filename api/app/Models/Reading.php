<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['device_id', 'measured_at', 'ch4_ppm', 'ch4_pct', 'co2_pct', 'h2s_ppm', 'voc_index', 'leak_rate_gph', 'battery_pct', 'temperature_c', 'pressure_hpa'])]
class Reading extends Model
{
    public $timestamps = false;

    protected function casts(): array
    {
        return array_fill_keys(['ch4_ppm', 'ch4_pct', 'co2_pct', 'h2s_ppm', 'leak_rate_gph', 'temperature_c', 'pressure_hpa'], 'float') + ['measured_at' => 'datetime'];
    }

    public function device(): BelongsTo
    {
        return $this->belongsTo(Device::class);
    }
}
