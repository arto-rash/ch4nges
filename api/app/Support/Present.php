<?php

namespace App\Support;

use App\Models\Alert;
use App\Models\Device;
use App\Models\FieldVisit;
use App\Models\MapSheet;
use App\Models\PluggingEvent;
use App\Models\Well;

/** Shapes models into the JSON the web app reads. One place, so every endpoint agrees. */
class Present
{
    public static function wellSummary(Well $w): array
    {
        return [
            'code' => $w->code,
            'name' => $w->name,
            'status' => $w->status,
            'origin' => $w->origin,
            'lat' => $w->lat,
            'lng' => $w->lng,
            'risk' => $w->risk_score,
            'operator' => $w->operator,
            'field' => $w->field_name,
            'registry_api' => $w->registry_api,
            'is_demo' => $w->is_demo,
        ];
    }

    public static function well(Well $w): array
    {
        return self::wellSummary($w) + [
            'region' => $w->region ? ['slug' => $w->region->slug, 'name' => $w->region->name, 'country' => $w->region->country] : null,
            'registry' => $w->registry_api ? ['api' => $w->registry_api, 'status' => $w->registry_status, 'type' => $w->registry_type] : null,
            'detection' => $w->map_sheet_id ? [
                'sheet' => $w->sheet ? self::sheet($w->sheet) : null,
                'row' => $w->map_row,
                'col' => $w->map_col,
                'confidence' => $w->detection_confidence,
                'nearest_registry_m' => $w->nearest_registry_m,
            ] : null,
            'on_historical_map' => $w->on_historical_map,
            'risk_factors' => $w->risk_factors,
            'nearest_building_m' => $w->nearest_building_m,
            'nearest_water_m' => $w->nearest_water_m,
            'screening' => $w->screening,
            'latest_leak_gph' => $w->latest_leak_gph,
            'review_note' => $w->review_note,
            'next_statuses' => Well::TRANSITIONS[$w->status] ?? [],
            'visits' => $w->relationLoaded('visits') ? $w->visits->map(fn (FieldVisit $v) => self::visit($v)) : [],
            'device' => $w->relationLoaded('device') && $w->device ? self::device($w->device) : null,
            'alerts' => $w->relationLoaded('alerts') ? $w->alerts->map(fn (Alert $a) => self::alert($a)) : [],
            'pluggings' => $w->relationLoaded('pluggings') ? $w->pluggings->map(fn (PluggingEvent $p) => [
                'plugged_at' => $p->plugged_at?->toIso8601String(),
                'operator' => $p->operator,
                'leak_before_gph' => $p->leak_before_gph,
                'leak_after_gph' => $p->leak_after_gph,
                'verified_at' => $p->verified_at?->toIso8601String(),
                'notes' => $p->notes,
            ]) : [],
        ];
    }

    public static function sheet(MapSheet $s): array
    {
        return [
            'slug' => $s->slug,
            'name' => $s->name,
            'year' => $s->year,
            'scale' => $s->scale,
            'bounds' => $s->bounds,
            'image' => '/api/sheets/'.$s->slug.'/image',
            'width' => $s->width,
            'height' => $s->height,
            'source_url' => $s->source_url,
            'licence' => $s->licence,
            'metrics' => $s->metrics,
        ];
    }

    public static function visit(FieldVisit $v): array
    {
        return [
            'id' => $v->id,
            'visited_at' => $v->visited_at?->toIso8601String(),
            'by' => $v->user?->name,
            'casing_found' => $v->casing_found,
            'readings' => ['ch4_pct' => $v->ch4_pct, 'ch4_ppm' => $v->ch4_ppm, 'co2_pct' => $v->co2_pct, 'h2s_ppm' => $v->h2s_ppm, 'voc_ppm' => $v->voc_ppm],
            'chamber' => ['volume_l' => $v->chamber_volume_l, 'minutes' => $v->chamber_minutes, 'start_ppm' => $v->start_ppm, 'end_ppm' => $v->end_ppm, 'ambient_ppm' => $v->ambient_ppm],
            'leak_rate_gph' => $v->leak_rate_gph,
            'screening' => $v->screening,
            'gps_accuracy_m' => $v->gps_accuracy_m,
            'notes' => $v->notes,
            'photo' => $v->photo_path ? '/api/visits/'.$v->id.'/photo' : null,
            'is_demo' => $v->is_demo,
        ];
    }

    public static function device(Device $d): array
    {
        return [
            'serial' => $d->serial,
            'scenario' => $d->scenario,
            'status' => $d->status,
            'link' => $d->link,
            'battery_pct' => $d->battery_pct,
            'firmware' => $d->firmware,
            'installed_at' => $d->installed_at?->toIso8601String(),
            'last_seen_at' => $d->last_seen_at?->toIso8601String(),
            'is_demo' => $d->is_demo,
        ];
    }

    public static function alert(Alert $a): array
    {
        return [
            'id' => $a->id,
            'rule' => $a->rule,
            'severity' => $a->severity,
            'message' => $a->message,
            'value' => $a->value,
            'threshold' => $a->threshold,
            'triggered_at' => $a->triggered_at?->toIso8601String(),
            'acknowledged_at' => $a->acknowledged_at?->toIso8601String(),
            'well' => $a->relationLoaded('well') && $a->well ? ['code' => $a->well->code, 'name' => $a->well->name, 'status' => $a->well->status] : null,
            'device' => $a->relationLoaded('device') && $a->device ? $a->device->serial : null,
            'scenario' => $a->relationLoaded('device') && $a->device ? $a->device->scenario : null,
            'is_demo' => $a->is_demo,
        ];
    }
}
