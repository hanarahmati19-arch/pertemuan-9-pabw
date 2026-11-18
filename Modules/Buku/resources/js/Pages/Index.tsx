import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Book = {
    id: number;
    judul: string;
    penulis: string;
    penerbit: string;
    tahun_terbit: number;
    stok: number;
};

type BookForm = {
    judul: string;
    penulis: string;
    penerbit: string;
    tahun_terbit: string;
    stok: string;
};

type Props = {
    bukus: {
        data: Book[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
    };
    filters: { search: string | null };
    errors?: Record<string, string>;
    auth: { role: 'admin' | 'user' | null };
    flash: { success: string | null };
};

const emptyBook: BookForm = {
    judul: '',
    penulis: '',
    penerbit: '',
    tahun_terbit: '',
    stok: '',
};

export default function Index({
    bukus,
    filters,
    errors = {},
    auth,
    flash,
}: Props) {
    const [editingBook, setEditingBook] = useState<Book | null>(null);
    const [search, setSearch] = useState(filters.search ?? '');
    const form = useForm<BookForm>(emptyBook);
    const isAdmin = auth.role === 'admin';

    function editBook(book: Book) {
        setEditingBook(book);
        form.setData({
            judul: book.judul,
            penulis: book.penulis,
            penerbit: book.penerbit,
            tahun_terbit: String(book.tahun_terbit),
            stok: String(book.stok),
        });
        form.clearErrors();
    }

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const options = {
            onSuccess: () => {
                form.reset();
                setEditingBook(null);
            },
        };

        if (editingBook) {
            form.put(`/buku/${editingBook.id}`, options);
        } else {
            form.post('/buku', options);
        }
    }

    function deleteBook(book: Book) {
        if (window.confirm(`Hapus buku "${book.judul}"?`)) {
            router.delete(`/buku/${book.id}`);
        }
    }

    function searchBooks(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get('/buku', { search }, { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title="Daftar Buku" />
            <main className="space-y-6 p-4 md:p-6">
                <header>
                    <p className="text-sm font-medium text-muted-foreground">
                        SiPustaka / Koleksi
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold">Daftar Buku</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Cari koleksi buku perpustakaan kampus.
                    </p>
                </header>

                {flash.success && (
                    <p
                        role="status"
                        className="rounded-md bg-green-50 p-3 text-sm text-green-800"
                    >
                        {flash.success}
                    </p>
                )}

                {isAdmin && (
                    <form
                        onSubmit={submit}
                        className="space-y-4 rounded-lg border p-4"
                    >
                        <h2 className="font-semibold">
                            {editingBook ? 'Ubah Buku' : 'Tambah Buku'}
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            {(
                                [
                                    ['judul', 'Judul'],
                                    ['penulis', 'Penulis'],
                                    ['penerbit', 'Penerbit'],
                                    ['tahun_terbit', 'Tahun Terbit'],
                                    ['stok', 'Stok'],
                                ] as const
                            ).map(([name, label]) => (
                                <div key={name} className="space-y-2">
                                    <Label htmlFor={name}>{label}</Label>
                                    <Input
                                        id={name}
                                        name={name}
                                        type={
                                            name === 'tahun_terbit' ||
                                            name === 'stok'
                                                ? 'number'
                                                : 'text'
                                        }
                                        min={
                                            name === 'stok'
                                                ? 0
                                                : name === 'tahun_terbit'
                                                  ? 1000
                                                  : undefined
                                        }
                                        max={
                                            name === 'tahun_terbit'
                                                ? new Date().getFullYear()
                                                : undefined
                                        }
                                        value={form.data[name]}
                                        onChange={(event) =>
                                            form.setData(
                                                name,
                                                event.target.value,
                                            )
                                        }
                                        aria-invalid={Boolean(
                                            form.errors[name],
                                        )}
                                    />
                                    <InputError message={form.errors[name]} />
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <Button type="submit" disabled={form.processing}>
                                {editingBook
                                    ? 'Simpan Perubahan'
                                    : 'Tambah Buku'}
                            </Button>
                            {editingBook && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setEditingBook(null);
                                        form.reset();
                                        form.clearErrors();
                                    }}
                                >
                                    Batal
                                </Button>
                            )}
                        </div>
                    </form>
                )}

                <section className="space-y-4 rounded-lg border p-4">
                    <form onSubmit={searchBooks} className="space-y-2">
                        <div className="flex gap-2">
                            <Input
                                aria-label="Cari judul, penulis, atau penerbit"
                                placeholder="Cari judul, penulis, atau penerbit..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                aria-invalid={Boolean(errors?.search)}
                            />
                            <Button type="submit" variant="outline">
                                Cari
                            </Button>
                        </div>
                        <InputError message={errors?.search} />
                    </form>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[700px] text-left text-sm">
                            <thead>
                                <tr className="border-b text-muted-foreground">
                                    <th className="px-3 py-2">Judul</th>
                                    <th className="px-3 py-2">Penulis</th>
                                    <th className="px-3 py-2">Penerbit</th>
                                    <th className="px-3 py-2">Tahun</th>
                                    <th className="px-3 py-2">Stok</th>
                                    {isAdmin && (
                                        <th className="px-3 py-2">Aksi</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {bukus.data.map((book) => (
                                    <tr
                                        key={book.id}
                                        className="border-b last:border-0"
                                    >
                                        <td className="px-3 py-3 font-medium">
                                            {book.judul}
                                        </td>
                                        <td className="px-3 py-3">
                                            {book.penulis}
                                        </td>
                                        <td className="px-3 py-3">
                                            {book.penerbit}
                                        </td>
                                        <td className="px-3 py-3">
                                            {book.tahun_terbit}
                                        </td>
                                        <td className="px-3 py-3">
                                            {book.stok}
                                        </td>
                                        {isAdmin && (
                                            <td className="px-3 py-3">
                                                <div className="flex gap-2">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            editBook(book)
                                                        }
                                                    >
                                                        Ubah
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="destructive"
                                                        onClick={() =>
                                                            deleteBook(book)
                                                        }
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                                {bukus.data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={isAdmin ? 6 : 5}
                                            className="px-3 py-8 text-center text-muted-foreground"
                                        >
                                            Buku tidak ditemukan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <nav
                        aria-label="Halaman daftar buku"
                        className="flex flex-wrap gap-2"
                    >
                        {bukus.links.map((link, index) => {
                            const label = link.label
                                .replace('&laquo; Previous', 'Sebelumnya')
                                .replace('Next &raquo;', 'Berikutnya');

                            return link.url ? (
                                <Link
                                    key={`${index}-${label}`}
                                    href={link.url}
                                    preserveState
                                    className={`rounded border px-3 py-1 text-sm ${
                                        link.active
                                            ? 'bg-primary text-primary-foreground'
                                            : ''
                                    }`}
                                >
                                    {label}
                                </Link>
                            ) : (
                                <span
                                    key={`${index}-${label}`}
                                    className="rounded border px-3 py-1 text-sm text-muted-foreground"
                                >
                                    {label}
                                </span>
                            );
                        })}
                    </nav>
                    <p className="text-xs text-muted-foreground">
                        Total {bukus.total} buku
                    </p>
                </section>
            </main>
        </>
    );
}
