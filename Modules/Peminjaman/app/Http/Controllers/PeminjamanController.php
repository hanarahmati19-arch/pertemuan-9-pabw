<?php

namespace Modules\Peminjaman\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Peminjaman\Http\Requests\StorePeminjamanRequest;
use Modules\Peminjaman\Http\Requests\UpdatePeminjamanRequest;
use Modules\Peminjaman\Models\Peminjaman;

class PeminjamanController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Peminjaman::Index');
    }

    public function data(): JsonResponse
    {
        return response()->json([
            'data' => Peminjaman::query()->latest()->get(),
        ]);
    }

    public function store(StorePeminjamanRequest $request): JsonResponse
    {
        $data = $request->validated();
        unset($data['file']);

        if ($request->hasFile('file')) {
            $data['file_path'] = $this->storeFile($request->file('file'));
        }

        $peminjaman = Peminjaman::query()->create($data);

        return response()->json([
            'message' => 'Peminjaman berhasil ditambahkan.',
            'data' => $peminjaman,
        ], 201);
    }

    public function update(UpdatePeminjamanRequest $request, Peminjaman $peminjaman): JsonResponse
    {
        $data = $request->validated();
        unset($data['file']);
        $oldFilePath = $peminjaman->file_path;

        if ($request->hasFile('file')) {
            $data['file_path'] = $this->storeFile($request->file('file'));
        }

        $peminjaman->update($data);

        if (isset($data['file_path']) && $oldFilePath) {
            $this->deleteFile($oldFilePath);
        }
        return response()->json([
            'message' => 'Peminjaman berhasil diperbarui.',
            'data' => $peminjaman->fresh(),
        ]);
    }

    public function destroy(Peminjaman $peminjaman): JsonResponse
    {
        $filePath = $peminjaman->file_path;
        $peminjaman->delete();

        if ($filePath) {
            $this->deleteFile($filePath);
        }

        return response()->json(['message' => 'Peminjaman berhasil dihapus.']);
    }

    private function storeFile(?UploadedFile $file): string
    {
        abort_if(! $file, 422, 'Berkas tidak valid.');
        $path = $file->storePublicly('peminjaman', 'public');
        abort_if(! is_string($path), 500, 'Berkas gagal disimpan.');
        return $path;
    }

    private function deleteFile(string $path): void
    {
        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('public');
        if ($disk->exists($path) && ! $disk->delete($path)) {
            abort(500, 'Berkas peminjaman gagal dihapus.');
        }
    }
}
