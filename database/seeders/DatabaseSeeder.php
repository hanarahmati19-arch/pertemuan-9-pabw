<?php

namespace Database\Seeders;

use App\Actions\Teams\CreateTeam;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Modules\Buku\Database\Seeders\BukuDatabaseSeeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        foreach ([
            ['name' => 'Admin SiPustaka', 'email' => 'admin@sipustaka.test', 'role' => 'admin'],
            ['name' => 'Anggota SiPustaka', 'email' => 'anggota@sipustaka.test', 'role' => 'user'],
        ] as $attributes) {
            $user = User::query()->firstOrCreate(
                ['email' => $attributes['email']],
                [...$attributes, 'password' => Hash::make('password')],
            );

            if (! $user->personalTeam()) {
                app(CreateTeam::class)->handle($user, $user->name."'s Team", isPersonal: true);
            }
        }

        $this->call(BukuDatabaseSeeder::class);
    }
}
