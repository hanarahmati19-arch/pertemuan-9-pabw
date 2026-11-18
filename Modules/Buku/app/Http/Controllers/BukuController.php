<?php

namespace Modules\Buku\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Buku\Http\Requests\SearchBukuRequest;
use Modules\Buku\Http\Requests\StoreBukuRequest;
use Modules\Buku\Http\Requests\UpdateBukuRequest;
use Modules\Buku\Models\Buku;

class BukuController extends Controller
{
    public function index(SearchBukuRequest $request): Response
    {
        $search = $request->validated('search');

        return Inertia::render('Buku::Index', [
            'bukus' => Buku::query()
                ->when($search, fn ($query) => $query
                    ->where('judul', 'like', "%{$search}%")
                    ->orWhere('penulis', 'like', "%{$search}%")
                    ->orWhere('penerbit', 'like', "%{$search}%"))
                ->orderBy('judul')
                ->paginate(10)
                ->withQueryString(),
            'filters' => ['search' => $search],
        ]);
    }

    public function store(StoreBukuRequest $request): RedirectResponse
    {
        Buku::query()->create($request->validated());

        return to_route('buku.index')->with('success', 'Buku berhasil ditambahkan.');
    }

    public function update(UpdateBukuRequest $request, Buku $buku): RedirectResponse
    {
        $buku->update($request->validated());

        return to_route('buku.index')->with('success', 'Buku berhasil diperbarui.');
    }

    public function destroy(Buku $buku): RedirectResponse
    {
        $buku->delete();

        return to_route('buku.index')->with('success', 'Buku berhasil dihapus.');
    }
}
