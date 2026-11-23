<?php

namespace Tests\Feature;

use App\Models\Device;
use App\Models\Region;
use App\Models\User;
use App\Models\Well;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

abstract class Ch4ngesTestCase extends TestCase
{
    use RefreshDatabase;

    protected Region $region;

    protected function setUp(): void
    {
        parent::setUp();
        $this->region = Region::create(['slug' => 'test', 'name' => 'Test field', 'country' => 'Nowhere', 'kind' => 'pilot', 'bounds' => [0, 0, 1, 1]]);
    }

    protected function actingAsRole(string $role): User
    {
        $user = User::create(['name' => ucfirst($role), 'email' => "$role@example.test", 'password' => 'x', 'role' => $role]);
        Sanctum::actingAs($user);

        return $user;
    }

    protected function well(array $attrs = []): Well
    {
        static $n = 0;
        $n++;

        return Well::create($attrs + ['code' => sprintf('t-%04d', $n), 'name' => "Test $n", 'region_id' => $this->region->id, 'lat' => 0.5, 'lng' => 0.5, 'status' => 'candidate', 'origin' => 'map']);
    }

    protected function device(Well $well, string $token = 'secret'): Device
    {
        return Device::create(['serial' => 'SN-T'.$well->id, 'well_id' => $well->id, 'token_hash' => hash('sha256', $token)]);
    }
}
