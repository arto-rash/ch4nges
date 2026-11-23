<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The CH4NGES domain: regions, historical map sheets, wells and everything
 * that happens to a well on its way from "found on an old map" to "verified
 * sealed": field visits, Sentinel devices and their readings, alerts and
 * plugging events.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('regions', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('country');
            // validation: real map and registry data used to measure the detector.
            // pilot: where field work and monitoring happen (demo data for now).
            $table->string('kind');
            $table->json('bounds');
            $table->text('summary')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });

        Schema::create('map_sheets', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->foreignId('region_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedSmallInteger('year');
            $table->unsignedInteger('scale');
            $table->json('bounds');
            $table->string('image_path');
            $table->unsignedInteger('width');
            $table->unsignedInteger('height');
            $table->string('source_url');
            $table->string('licence');
            $table->json('metrics')->nullable();
            $table->timestamps();
        });

        Schema::create('wells', function (Blueprint $table) {
            $table->id();
            // URL slug. People see `name`: lease and well number, as wells are named in the field.
            $table->string('code')->unique();
            $table->string('name')->index();
            $table->foreignId('region_id')->constrained()->cascadeOnDelete();
            $table->decimal('lat', 10, 7);
            $table->decimal('lng', 10, 7);
            // candidate, confirmed, monitored, plugged, verified, dismissed, registered
            $table->string('status')->index();
            // map (found on a historical sheet), registry (official record), field (reported on site)
            $table->string('origin')->index();
            $table->string('registry_api')->nullable()->index();
            $table->string('registry_status')->nullable();
            $table->string('registry_type')->nullable();
            $table->string('operator')->nullable();
            $table->string('field_name')->nullable();
            $table->foreignId('map_sheet_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('map_row')->nullable();
            $table->unsignedInteger('map_col')->nullable();
            $table->decimal('detection_confidence', 4, 3)->nullable();
            $table->boolean('on_historical_map')->default(false);
            $table->decimal('nearest_registry_m', 8, 1)->nullable();
            $table->unsignedTinyInteger('risk_score')->nullable();
            $table->json('risk_factors')->nullable();
            $table->decimal('nearest_building_m', 8, 1)->nullable();
            $table->decimal('nearest_water_m', 8, 1)->nullable();
            // non_detect, detect, detect_high (US federal screening groups)
            $table->string('screening')->nullable();
            $table->decimal('latest_leak_gph', 8, 3)->nullable();
            // Why a well was dismissed, e.g. "Map lettering, not a well" after a visual check.
            $table->string('review_note')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
            $table->index(['lat', 'lng']);
        });

        Schema::create('field_visits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('well_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('visited_at');
            $table->decimal('lat', 10, 7)->nullable();
            $table->decimal('lng', 10, 7)->nullable();
            $table->decimal('gps_accuracy_m', 6, 1)->nullable();
            $table->boolean('casing_found')->nullable();
            $table->decimal('ch4_pct', 6, 3)->nullable();
            $table->decimal('ch4_ppm', 10, 1)->nullable();
            $table->decimal('co2_pct', 6, 3)->nullable();
            $table->decimal('h2s_ppm', 8, 2)->nullable();
            $table->decimal('voc_ppm', 8, 2)->nullable();
            $table->decimal('chamber_volume_l', 6, 2)->nullable();
            $table->decimal('chamber_minutes', 6, 2)->nullable();
            $table->decimal('ambient_ppm', 8, 2)->nullable();
            $table->decimal('start_ppm', 10, 1)->nullable();
            $table->decimal('end_ppm', 10, 1)->nullable();
            $table->decimal('leak_rate_gph', 8, 3)->nullable();
            $table->string('screening')->nullable();
            $table->text('notes')->nullable();
            $table->string('photo_path')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });

        Schema::create('devices', function (Blueprint $table) {
            $table->id();
            $table->string('serial')->unique();
            $table->foreignId('well_id')->nullable()->constrained()->nullOnDelete();
            // Simulated bench units carry a scenario (steady, sour, spike, post_plug, battery) instead of a real well.
            $table->string('scenario')->nullable();
            $table->string('status')->default('online');
            $table->string('link')->default('lora');
            $table->unsignedTinyInteger('battery_pct')->nullable();
            $table->string('firmware')->nullable();
            $table->timestamp('installed_at')->nullable();
            $table->timestamp('last_seen_at')->nullable();
            $table->string('token_hash')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });

        Schema::create('readings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained()->cascadeOnDelete();
            $table->timestamp('measured_at');
            $table->decimal('ch4_ppm', 10, 1)->nullable();
            $table->decimal('ch4_pct', 6, 3)->nullable();
            $table->decimal('co2_pct', 6, 3)->nullable();
            $table->decimal('h2s_ppm', 8, 2)->nullable();
            $table->unsignedSmallInteger('voc_index')->nullable();
            $table->decimal('leak_rate_gph', 8, 3)->nullable();
            $table->unsignedTinyInteger('battery_pct')->nullable();
            $table->decimal('temperature_c', 5, 1)->nullable();
            $table->decimal('pressure_hpa', 6, 1)->nullable();
            $table->index(['device_id', 'measured_at']);
        });

        Schema::create('alerts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('well_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('device_id')->nullable()->constrained()->nullOnDelete();
            $table->string('rule');
            $table->string('severity');
            $table->string('message');
            $table->decimal('value', 12, 3)->nullable();
            $table->decimal('threshold', 12, 3)->nullable();
            $table->timestamp('triggered_at');
            $table->timestamp('acknowledged_at')->nullable();
            $table->foreignId('acknowledged_by')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
            $table->index(['acknowledged_at', 'triggered_at']);
        });

        Schema::create('plugging_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('well_id')->constrained()->cascadeOnDelete();
            $table->timestamp('plugged_at');
            $table->string('operator')->nullable();
            $table->decimal('leak_before_gph', 8, 3)->nullable();
            $table->decimal('leak_after_gph', 8, 3)->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['plugging_events', 'alerts', 'readings', 'devices', 'field_visits', 'wells', 'map_sheets', 'regions'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
