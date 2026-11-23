<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'well_id', 'user_id', 'visited_at', 'lat', 'lng', 'gps_accuracy_m', 'casing_found', 'ch4_pct', 'ch4_ppm', 'co2_pct',
    'h2s_ppm', 'voc_ppm', 'chamber_volume_l', 'chamber_minutes', 'ambient_ppm', 'start_ppm', 'end_ppm', 'leak_rate_gph',
    'screening', 'notes', 'photo_path', 'is_demo',
])]
class FieldVisit extends Model
{
    protected function casts(): array
    {
        $floats = ['lat', 'lng', 'gps_accuracy_m', 'ch4_pct', 'ch4_ppm', 'co2_pct', 'h2s_ppm', 'voc_ppm', 'chamber_volume_l', 'chamber_minutes', 'ambient_ppm', 'start_ppm', 'end_ppm', 'leak_rate_gph'];

        return array_fill_keys($floats, 'float') + ['visited_at' => 'datetime', 'casing_found' => 'boolean', 'is_demo' => 'boolean'];
    }

    public function well(): BelongsTo
    {
        return $this->belongsTo(Well::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
