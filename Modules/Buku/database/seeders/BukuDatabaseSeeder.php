<?php

namespace Modules\Buku\Database\Seeders;

use Illuminate\Database\Seeder;
use Modules\Buku\Models\Buku;

class BukuDatabaseSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach ([
            ['Laskar Pelangi', 'Andrea Hirata', 'Bentang Pustaka', 2005, 8],
            ['Bumi Manusia', 'Pramoedya Ananta Toer', 'Hasta Mitra', 1980, 5],
            ['Negeri 5 Menara', 'Ahmad Fuadi', 'Gramedia Pustaka Utama', 2009, 7],
            ['Pulang', 'Tere Liye', 'Republika', 2015, 6],
            ['Filosofi Teras', 'Henry Manampiring', 'Kompas', 2018, 4],
        ] as [$judul, $penulis, $penerbit, $tahunTerbit, $stok]) {
            Buku::query()->firstOrCreate(
                ['judul' => $judul],
                [
                    'penulis' => $penulis,
                    'penerbit' => $penerbit,
                    'tahun_terbit' => $tahunTerbit,
                    'stok' => $stok,
                ],
            );
        }
    }
}
