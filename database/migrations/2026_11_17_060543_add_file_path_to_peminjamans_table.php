<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('peminjamans', function (Blueprint $table) {
            if (! Schema::hasColumn('peminjamans', 'file_path')) {
                Schema::table('peminjamans', function (Blueprint $table) {
                    $table->string('file_path')->nullable();
                });
            }

            $tanggalKembali = collect(Schema::getColumns('peminjamans'))
                ->firstWhere('name', 'tanggal_kembali');

            if ($tanggalKembali && ! $tanggalKembali['nullable']) {
                Schema::table('peminjamans', function (Blueprint $table) {
                    $table->date('tanggal_kembali')->nullable()->change();
                });
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('peminjamans', function (Blueprint $table) {
            if (Schema::hasColumn('peminjamans', 'file_path')) {
                Schema::table('peminjamans', function (Blueprint $table) {
                    $table->dropColumn('file_path');
                });
            }
        });
    }
};
