import { Head } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Loan = {
    id: number;
    nama_peminjam: string;
    judul_buku: string;
    tanggal_pinjam: string;
    tanggal_kembali: string | null;
    status: 'Dipinjam' | 'Dikembalikan';
    file_path: string | null;
    file_url: string | null;
};

type LoanFields = {
    nama_peminjam: string;
    judul_buku: string;
    tanggal_pinjam: string;
    tanggal_kembali: string;
    status: Loan['status'];
    file: File | null;
};

type ApiResult<T> = {
    data: T;
    message?: string;
    errors?: Record<string, string[]>;
};

const emptyLoan: LoanFields = {
    nama_peminjam: '',
    judul_buku: '',
    tanggal_pinjam: '',
    tanggal_kembali: '',
    status: 'Dipinjam',
    file: null,
};

function csrfToken(): string {
    const token = document.querySelector<HTMLMetaElement>(
        'meta[name="csrf-token"]',
    )?.content;

    if (!token) {
        throw new Error('Token keamanan tidak ditemukan. Muat ulang halaman.');
    }

    return token;
}

export default function Index() {
    const [loans, setLoans] = useState<Loan[]>([]);
    const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
    const [fields, setFields] = useState<LoanFields>(emptyLoan);
    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const loadLoans = useCallback(async () => {
        setLoading(true);

        try {
            const response = await fetch('/peminjaman/data', {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            const result = (await response.json()) as ApiResult<Loan[]>;

            if (!response.ok) {
                throw new Error('Daftar peminjaman gagal dimuat.');
            }

            setLoans(result.data);
        } catch (error) {
            if (!(error instanceof Error)) {
                throw error;
            }

            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadLoans();
    }, [loadLoans]);

    function updateField<Key extends keyof LoanFields>(
        key: Key,
        value: LoanFields[Key],
    ) {
        setFields((current) => ({ ...current, [key]: value }));
    }

    function editLoan(loan: Loan) {
        setEditingLoan(loan);
        setFields({
            nama_peminjam: loan.nama_peminjam,
            judul_buku: loan.judul_buku,
            tanggal_pinjam: loan.tanggal_pinjam,
            tanggal_kembali: loan.tanggal_kembali ?? '',
            status: loan.status,
            file: null,
        });
        setErrors({});
        setMessage('');
    }

    function resetForm() {
        setEditingLoan(null);
        setFields(emptyLoan);
        setErrors({});
    }

    async function saveLoan(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setErrors({});
        setMessage('');

        try {
            const formData = new FormData();
            formData.append('nama_peminjam', fields.nama_peminjam);
            formData.append('judul_buku', fields.judul_buku);
            formData.append('tanggal_pinjam', fields.tanggal_pinjam);
            formData.append('tanggal_kembali', fields.tanggal_kembali);
            formData.append('status', fields.status);

            if (fields.file) {
                formData.append('file', fields.file);
            }

            if (editingLoan) {
                formData.append('_method', 'PUT');
            }

            const response = await fetch(
                editingLoan
                    ? `/peminjaman/data/${editingLoan.id}`
                    : '/peminjaman/data',
                {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': csrfToken(),
                    },
                    credentials: 'same-origin',
                    body: formData,
                },
            );
            const result = (await response.json()) as ApiResult<Loan>;

            if (response.status === 422) {
                setErrors(result.errors ?? {});
                setMessage('Periksa kembali data yang ditandai.');
                return;
            }

            if (!response.ok) {
                throw new Error(result.message ?? 'Peminjaman gagal disimpan.');
            }

            setLoans((current) =>
                editingLoan
                    ? current.map((loan) =>
                          loan.id === result.data.id ? result.data : loan,
                      )
                    : [result.data, ...current],
            );
            setMessage(result.message ?? 'Data berhasil disimpan.');
            resetForm();
        } catch (error) {
            if (!(error instanceof Error)) {
                throw error;
            }

            setMessage(error.message);
        } finally {
            setSaving(false);
        }
    }

    async function deleteLoan(loan: Loan) {
        if (!window.confirm(`Hapus peminjaman ${loan.nama_peminjam}?`)) {
            return;
        }

        setMessage('');

        try {
            const response = await fetch(`/peminjaman/data/${loan.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken(),
                },
                credentials: 'same-origin',
            });
            const result = (await response.json()) as ApiResult<never>;

            if (!response.ok) {
                throw new Error(result.message ?? 'Peminjaman gagal dihapus.');
            }

            setLoans((current) =>
                current.filter((item) => item.id !== loan.id),
            );
            setMessage(result.message ?? 'Peminjaman berhasil dihapus.');
        } catch (error) {
            if (!(error instanceof Error)) {
                throw error;
            }

            setMessage(error.message);
        }
    }

    return (
        <>
            <Head title="Peminjaman" />
            <main className="space-y-6 p-4 md:p-6">
                <header>
                    <p className="text-sm font-medium text-muted-foreground">
                        SiPustaka / Transaksi
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold">
                        Peminjaman Buku
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Seluruh operasi data pada halaman ini memakai Fetch API.
                    </p>
                </header>

                {message && (
                    <p role="status" className="rounded-md border p-3 text-sm">
                        {message}
                    </p>
                )}

                <form
                    onSubmit={saveLoan}
                    className="space-y-4 rounded-lg border p-4"
                >
                    <h2 className="font-semibold">
                        {editingLoan ? 'Ubah Peminjaman' : 'Tambah Peminjaman'}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="nama_peminjam">Nama Peminjam</Label>
                            <Input
                                id="nama_peminjam"
                                value={fields.nama_peminjam}
                                onChange={(event) =>
                                    updateField(
                                        'nama_peminjam',
                                        event.target.value,
                                    )
                                }
                                aria-invalid={Boolean(errors.nama_peminjam)}
                            />
                            <InputError message={errors.nama_peminjam?.[0]} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="judul_buku">Judul Buku</Label>
                            <Input
                                id="judul_buku"
                                value={fields.judul_buku}
                                onChange={(event) =>
                                    updateField(
                                        'judul_buku',
                                        event.target.value,
                                    )
                                }
                                aria-invalid={Boolean(errors.judul_buku)}
                            />
                            <InputError message={errors.judul_buku?.[0]} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="tanggal_pinjam">
                                Tanggal Pinjam
                            </Label>
                            <Input
                                id="tanggal_pinjam"
                                type="date"
                                value={fields.tanggal_pinjam}
                                onChange={(event) =>
                                    updateField(
                                        'tanggal_pinjam',
                                        event.target.value,
                                    )
                                }
                                aria-invalid={Boolean(errors.tanggal_pinjam)}
                            />
                            <InputError message={errors.tanggal_pinjam?.[0]} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="tanggal_kembali">
                                Tanggal Kembali
                            </Label>
                            <Input
                                id="tanggal_kembali"
                                type="date"
                                value={fields.tanggal_kembali}
                                onChange={(event) =>
                                    updateField(
                                        'tanggal_kembali',
                                        event.target.value,
                                    )
                                }
                                aria-invalid={Boolean(errors.tanggal_kembali)}
                            />
                            <InputError message={errors.tanggal_kembali?.[0]} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="status">Status</Label>
                            <select
                                id="status"
                                value={fields.status}
                                onChange={(event) =>
                                    updateField(
                                        'status',
                                        event.target.value as Loan['status'],
                                    )
                                }
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                aria-invalid={Boolean(errors.status)}
                            >
                                <option value="Dipinjam">Dipinjam</option>
                                <option value="Dikembalikan">
                                    Dikembalikan
                                </option>
                            </select>
                            <InputError message={errors.status?.[0]} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="file">
                                Bukti Peminjaman (JPG/PNG/PDF, maks. 2 MB)
                            </Label>
                            <Input
                                id="file"
                                type="file"
                                accept=".jpg,.jpeg,.png,.pdf"
                                onChange={(event) =>
                                    updateField(
                                        'file',
                                        event.target.files?.[0] ?? null,
                                    )
                                }
                                aria-invalid={Boolean(errors.file)}
                            />
                            <InputError message={errors.file?.[0]} />
                            {editingLoan?.file_url && (
                                <a
                                    href={editingLoan.file_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-sm text-primary underline"
                                >
                                    Buka bukti tersimpan
                                </a>
                            )}
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button type="submit" disabled={saving}>
                            {saving
                                ? 'Menyimpan...'
                                : editingLoan
                                  ? 'Simpan Perubahan'
                                  : 'Tambah Peminjaman'}
                        </Button>
                        {editingLoan && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={resetForm}
                            >
                                Batal
                            </Button>
                        )}
                    </div>
                </form>

                <section className="overflow-x-auto rounded-lg border p-4">
                    {loading ? (
                        <p className="py-6 text-center text-sm text-muted-foreground">
                            Memuat data...
                        </p>
                    ) : (
                        <table className="w-full min-w-[900px] text-left text-sm">
                            <thead>
                                <tr className="border-b text-muted-foreground">
                                    <th className="px-3 py-2">Peminjam</th>
                                    <th className="px-3 py-2">Judul Buku</th>
                                    <th className="px-3 py-2">
                                        Tanggal Pinjam
                                    </th>
                                    <th className="px-3 py-2">
                                        Tanggal Kembali
                                    </th>
                                    <th className="px-3 py-2">Status</th>
                                    <th className="px-3 py-2">Bukti</th>
                                    <th className="px-3 py-2">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loans.map((loan) => (
                                    <tr
                                        key={loan.id}
                                        className="border-b last:border-0"
                                    >
                                        <td className="px-3 py-3">
                                            {loan.nama_peminjam}
                                        </td>
                                        <td className="px-3 py-3">
                                            {loan.judul_buku}
                                        </td>
                                        <td className="px-3 py-3">
                                            {loan.tanggal_pinjam}
                                        </td>
                                        <td className="px-3 py-3">
                                            {loan.tanggal_kembali ?? '-'}
                                        </td>
                                        <td className="px-3 py-3">
                                            {loan.status}
                                        </td>
                                        <td className="px-3 py-3">
                                            {loan.file_url ? (
                                                <a
                                                    href={loan.file_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-primary underline"
                                                >
                                                    Buka berkas
                                                </a>
                                            ) : (
                                                '-'
                                            )}
                                        </td>
                                        <td className="px-3 py-3">
                                            <div className="flex gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        editLoan(loan)
                                                    }
                                                >
                                                    Ubah
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() =>
                                                        void deleteLoan(loan)
                                                    }
                                                >
                                                    Hapus
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {loans.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-3 py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada data peminjaman.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </section>
            </main>
        </>
    );
}
