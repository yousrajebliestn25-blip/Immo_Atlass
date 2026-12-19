<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * `translations` holds {"field": {"fr": …, "ar": …, "en": …}}. The plain columns keep the
 * French text (or the only language typed), which is what sorting and fallback use.
 */
return new class extends Migration
{
    private const TABLES = ['cities', 'features', 'agencies', 'properties', 'inquiries', 'moderation_logs'];

    public function up(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->json('translations')->nullable());
        }
    }

    public function down(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->dropColumn('translations'));
        }
    }
};
