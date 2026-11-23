<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Demo accounts sign in with one click (DEMO_LOGINS=true); their passwords are random.
        $accounts = [
            ['regulator@ch4nges.demo', 'Aysel Karimova', 'regulator', 'State regulator (demo)'],
            ['field@ch4nges.demo', 'Murad Aliyev', 'field', 'CH4NGES field team'],
            ['admin@ch4nges.demo', 'Nigar Hasanova', 'admin', 'CH4NGES'],
            ['viewer@ch4nges.demo', 'Elvin Guliyev', 'viewer', 'Partner NGO (demo)'],
        ];
        foreach ($accounts as [$email, $name, $role, $org]) {
            User::updateOrCreate(['email' => $email], [
                'name' => $name,
                'role' => $role,
                'organisation' => $org,
                'password' => Hash::make(Str::random(40)),
                'email_verified_at' => now(),
            ]);
        }
    }
}
