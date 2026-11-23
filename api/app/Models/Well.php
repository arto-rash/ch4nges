<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'code', 'name', 'region_id', 'lat', 'lng', 'status', 'origin', 'registry_api', 'registry_status', 'registry_type',
    'operator', 'field_name', 'map_sheet_id', 'map_row', 'map_col', 'detection_confidence', 'on_historical_map',
    'nearest_registry_m', 'risk_score', 'risk_factors', 'nearest_building_m', 'nearest_water_m', 'screening',
    'latest_leak_gph', 'review_note', 'is_demo',
])]
class Well extends Model
{
    /** The path a well takes through CH4NGES. "registered" wells are already in an official registry. */
    public const STATUSES = ['candidate', 'confirmed', 'monitored', 'plugged', 'verified', 'dismissed', 'registered'];

    /**
     * Allowed status changes. A candidate is checked on site (confirmed or dismissed), a confirmed
     * well gets a Sentinel or goes straight to plugging, and a plugged well is verified by a
     * measurement after plugging.
     */
    public const TRANSITIONS = [
        'candidate' => ['confirmed', 'dismissed'],
        'confirmed' => ['monitored', 'plugged', 'dismissed'],
        'monitored' => ['plugged'],
        'plugged' => ['verified', 'monitored'],
        'verified' => [],
        'dismissed' => ['candidate'],
        'registered' => ['confirmed', 'monitored', 'plugged'],
    ];

    protected function casts(): array
    {
        return [
            'lat' => 'float',
            'lng' => 'float',
            'detection_confidence' => 'float',
            'nearest_registry_m' => 'float',
            'nearest_building_m' => 'float',
            'nearest_water_m' => 'float',
            'latest_leak_gph' => 'float',
            'risk_factors' => 'array',
            'on_historical_map' => 'boolean',
            'is_demo' => 'boolean',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'code';
    }

    public function region(): BelongsTo
    {
        return $this->belongsTo(Region::class);
    }

    public function sheet(): BelongsTo
    {
        return $this->belongsTo(MapSheet::class, 'map_sheet_id');
    }

    public function visits(): HasMany
    {
        return $this->hasMany(FieldVisit::class)->latest('visited_at');
    }

    public function device(): HasOne
    {
        return $this->hasOne(Device::class);
    }

    public function alerts(): HasMany
    {
        return $this->hasMany(Alert::class)->latest('triggered_at');
    }

    public function pluggings(): HasMany
    {
        return $this->hasMany(PluggingEvent::class)->latest('plugged_at');
    }

    public function canMoveTo(string $status): bool
    {
        return in_array($status, self::TRANSITIONS[$this->status] ?? [], true);
    }
}
