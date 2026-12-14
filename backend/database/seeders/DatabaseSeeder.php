<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * php artisan migrate:fresh --seed
     *
     * Demo accounts (password: "password"):
     *   admin@immo.ma              — Admin
     *   karim@atlasprestige.ma     — Agency owner (Atlas Prestige)
     *   leila@palmeraie-estates.ma — Agency owner (Palmeraie Estates)
     *   youssef@gmail.com          — Private owner
     *   imane@gmail.com            — Client
     */
    public function run(): void
    {
        $this->call([
            ReferenceDataSeeder::class,
            UserAndAgencySeeder::class,
            PropertySeeder::class,
            ActivitySeeder::class,
        ]);
    }

    public static function data(): array
    {
        static $data;

        return $data ??= json_decode(
            file_get_contents(database_path('data/seed.json')),
            true,
            flags: JSON_THROW_ON_ERROR,
        );
    }
}
