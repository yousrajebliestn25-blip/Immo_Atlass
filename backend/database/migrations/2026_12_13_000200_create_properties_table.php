<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('properties', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 20)->unique();
            $table->string('slug', 200)->unique();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('agency_id')->nullable()->constrained('agencies')->nullOnDelete();
            $table->foreignId('city_id')->constrained('cities')->restrictOnDelete();

            $table->string('title', 160);
            $table->text('description');
            $table->enum('transaction_type', ['sale', 'rent']);
            $table->enum('property_type', ['apartment', 'villa', 'riad', 'commercial']);
            $table->decimal('price', 14, 2);
            $table->char('currency', 3)->default('MAD');
            $table->enum('rent_period', ['month', 'week', 'day'])->nullable();

            $table->decimal('surface_area', 10, 2)->nullable();
            $table->decimal('land_area', 12, 2)->nullable();
            $table->unsignedTinyInteger('bedrooms')->nullable();
            $table->unsignedTinyInteger('bathrooms')->nullable();
            $table->smallInteger('floor')->nullable();
            $table->unsignedSmallInteger('year_built')->nullable();
            $table->unsignedTinyInteger('parking_spaces')->default(0);
            $table->boolean('is_furnished')->default(false);

            $table->string('address')->nullable();
            $table->string('neighborhood', 120)->nullable();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);

            $table->enum('status', ['available', 'sold', 'rented'])->default('available');
            $table->enum('moderation_status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->string('rejection_reason', 500)->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->boolean('is_featured')->default(false);
            $table->unsignedInteger('views_count')->default(0);

            $table->timestamps();
            $table->softDeletes();

            // Main public search path
            $table->index(
                ['moderation_status', 'status', 'transaction_type', 'property_type', 'city_id', 'price'],
                'idx_props_search'
            );
            $table->index(['latitude', 'longitude'], 'idx_props_geo');
            $table->index(['user_id', 'moderation_status'], 'idx_props_owner');
            $table->index(['agency_id', 'status'], 'idx_props_agency');
            $table->index(['is_featured', 'published_at'], 'idx_props_featured');
            $table->index('bedrooms');
        });

        if (DB::getDriverName() === 'mysql') {
            Schema::table('properties', function (Blueprint $table) {
                $table->fullText(['title', 'description', 'neighborhood'], 'ft_props_text');
            });
            DB::statement('ALTER TABLE properties ADD CONSTRAINT chk_props_price CHECK (price >= 0)');
            DB::statement('ALTER TABLE properties ADD CONSTRAINT chk_props_lat CHECK (latitude BETWEEN -90 AND 90)');
            DB::statement('ALTER TABLE properties ADD CONSTRAINT chk_props_lng CHECK (longitude BETWEEN -180 AND 180)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('properties');
    }
};
