<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Modules\Buku\Models\Buku;
use Modules\Peminjaman\Models\Peminjaman;

test('members can view books while admin pages return forbidden', function () {
    $member = User::factory()->create(['role' => 'user']);
    Buku::query()->create([
        'judul' => 'Buku Uji',
        'penulis' => 'Penulis',
        'penerbit' => 'Penerbit',
        'tahun_terbit' => 2024,
        'stok' => 3,
    ]);

    $this->actingAs($member)
        ->get('/buku')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('bukus.data.0.judul', 'Buku Uji'),
        );

    $this->get('/users')->assertForbidden();
});

test('admins can manage books and members cannot mutate them', function () {
    $member = User::factory()->create(['role' => 'user']);
    $this->actingAs($member)
        ->post('/buku', [
            'judul' => 'Buku Anggota',
            'penulis' => 'Penulis',
            'penerbit' => 'Penerbit',
            'tahun_terbit' => 2024,
            'stok' => 2,
        ])
        ->assertForbidden();

    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)
        ->from('/buku')
        ->post('/buku', [
            'judul' => 'Buku Admin',
            'penulis' => 'Penulis',
            'penerbit' => 'Penerbit',
            'tahun_terbit' => 2024,
            'stok' => 2,
        ])
        ->assertRedirect('/buku')
        ->assertSessionHasNoErrors();

    $book = Buku::query()->where('judul', 'Buku Admin')->firstOrFail();
    $this->put("/buku/{$book->id}", [
        'judul' => 'Buku Diperbarui',
        'penulis' => 'Penulis Baru',
        'penerbit' => 'Penerbit Baru',
        'tahun_terbit' => 2025,
        'stok' => 4,
    ])->assertRedirect('/buku');

    $this->delete("/buku/{$book->id}")->assertRedirect('/buku');
    expect(Buku::query()->whereKey($book->id)->exists())->toBeFalse();
});

test('admins cannot remove or demote their own account', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin);

    $this->put("/users/{$admin->id}", [
        'name' => $admin->name,
        'email' => $admin->email,
        'role' => 'user',
    ])->assertForbidden();

    $this->delete("/users/{$admin->id}")->assertForbidden();
});

test('admins can create, update, and delete other user accounts', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin);

    $this->post('/users', [
        'name' => 'Anggota Baru',
        'email' => 'anggota-baru@example.test',
        'role' => 'user',
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertRedirect('/users');

    $user = User::query()->where('email', 'anggota-baru@example.test')->firstOrFail();
    $this->put("/users/{$user->id}", [
        'name' => 'Admin Baru',
        'email' => 'admin-baru@example.test',
        'role' => 'admin',
        'password' => '',
    ])->assertRedirect('/users');

    expect($user->fresh()->role)->toBe('admin');

    $this->delete("/users/{$user->id}")->assertRedirect('/users');
    expect(User::query()->whereKey($user->id)->exists())->toBeFalse();
});

test('members manage loans with fetch endpoints and uploaded files are replaced and removed', function () {
    Storage::fake('public');
    $member = User::factory()->create(['role' => 'user']);
    $headers = ['Accept' => 'application/json'];

    $created = $this->actingAs($member)->post('/peminjaman/data', [
        'nama_peminjam' => 'Anggota Uji',
        'judul_buku' => 'Buku Uji',
        'tanggal_pinjam' => now()->toDateString(),
        'tanggal_kembali' => now()->addDay()->toDateString(),
        'status' => 'Dipinjam',
        'file' => UploadedFile::fake()->create('bukti.pdf', 10, 'application/pdf'),
    ], $headers)->assertCreated();

    $loan = Peminjaman::query()->findOrFail($created->json('data.id'));
    $originalPath = $loan->file_path;
    expect($originalPath)->not->toBeNull();
    Storage::disk('public')->assertExists($originalPath);

    $this->getJson('/peminjaman/data')
        ->assertOk()
        ->assertJsonPath('data.0.nama_peminjam', 'Anggota Uji');

    $this->post("/peminjaman/data/{$loan->id}", [
        '_method' => 'PUT',
        'nama_peminjam' => 'Anggota Uji',
        'judul_buku' => 'Buku Baru',
        'tanggal_pinjam' => now()->toDateString(),
        'tanggal_kembali' => '',
        'status' => 'Dikembalikan',
        'file' => UploadedFile::fake()->create('bukti-baru.pdf', 10, 'application/pdf'),
    ], $headers)
        ->assertOk()
        ->assertJsonPath('data.judul_buku', 'Buku Baru');

    $loan->refresh();
    $replacementPath = $loan->file_path;
    expect($replacementPath)->not->toBe($originalPath);
    Storage::disk('public')->assertMissing($originalPath);
    Storage::disk('public')->assertExists($replacementPath);

    $this->deleteJson("/peminjaman/data/{$loan->id}")
        ->assertOk()
        ->assertJsonPath('message', 'Peminjaman berhasil dihapus.');

    Storage::disk('public')->assertMissing($replacementPath);
    expect(Peminjaman::query()->whereKey($loan->id)->exists())->toBeFalse();
});

test('loan fetch endpoint returns field validation errors as 422 JSON', function () {
    $member = User::factory()->create(['role' => 'user']);

    $this->actingAs($member)
        ->postJson('/peminjaman/data', [
            'nama_peminjam' => '',
            'judul_buku' => '',
            'tanggal_pinjam' => '',
            'status' => 'unknown',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['nama_peminjam', 'judul_buku', 'tanggal_pinjam', 'status']);
});

test('database seeder creates demo roles and at least five books', function () {
    $this->seed();

    expect(User::query()->where('role', 'admin')->exists())->toBeTrue()
        ->and(User::query()->where('role', 'user')->exists())->toBeTrue()
        ->and(Buku::query()->count())->toBeGreaterThanOrEqual(5);
});
