import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type User = {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'user';
    created_at: string;
};

type UserForm = {
    name: string;
    email: string;
    role: 'admin' | 'user';
    password: string;
    password_confirmation: string;
};

type Props = {
    users: User[];
    auth: { user: { id: number } | null };
    flash: { success: string | null };
};

const emptyUser: UserForm = {
    name: '',
    email: '',
    role: 'user',
    password: '',
    password_confirmation: '',
};

export default function Index({ users, auth, flash }: Props) {
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const form = useForm<UserForm>(emptyUser);

    function editUser(user: User) {
        setEditingUser(user);
        form.setData({
            name: user.name,
            email: user.email,
            role: user.role,
            password: '',
            password_confirmation: '',
        });
        form.clearErrors();
    }

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = {
            onSuccess: () => {
                setEditingUser(null);
                form.reset();
            },
        };

        if (editingUser) {
            form.put(`/users/${editingUser.id}`, options);
        } else {
            form.post('/users', options);
        }
    }

    function deleteUser(user: User) {
        if (user.id === auth.user?.id) {
            return;
        }

        if (window.confirm(`Hapus akun ${user.name}?`)) {
            router.delete(`/users/${user.id}`);
        }
    }

    return (
        <>
            <Head title="Manajemen Pengguna" />
            <main className="space-y-6 p-4 md:p-6">
                <header>
                    <p className="text-sm font-medium text-muted-foreground">
                        SiPustaka / Administrasi
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold">
                        Manajemen Pengguna
                    </h1>
                </header>

                {flash.success && (
                    <p
                        role="status"
                        className="rounded-md bg-green-50 p-3 text-sm text-green-800"
                    >
                        {flash.success}
                    </p>
                )}

                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border p-4"
                >
                    <h2 className="font-semibold">
                        {editingUser ? 'Ubah Akun' : 'Tambah Akun'}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="name">Nama</Label>
                            <Input
                                id="name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                aria-invalid={Boolean(form.errors.name)}
                            />
                            <InputError message={form.errors.name} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData('email', event.target.value)
                                }
                                aria-invalid={Boolean(form.errors.email)}
                            />
                            <InputError message={form.errors.email} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="role">Role</Label>
                            <select
                                id="role"
                                value={form.data.role}
                                onChange={(event) =>
                                    form.setData(
                                        'role',
                                        event.target.value as 'admin' | 'user',
                                    )
                                }
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                aria-invalid={Boolean(form.errors.role)}
                            >
                                <option
                                    value="user"
                                    disabled={editingUser?.id === auth.user?.id}
                                >
                                    User
                                </option>
                                <option value="admin">Admin</option>
                            </select>
                            <InputError message={form.errors.role} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">
                                Kata Sandi{' '}
                                {editingUser && '(kosongkan jika tidak diubah)'}
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                autoComplete="new-password"
                                value={form.data.password}
                                onChange={(event) =>
                                    form.setData('password', event.target.value)
                                }
                                aria-invalid={Boolean(form.errors.password)}
                            />
                            <InputError message={form.errors.password} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password_confirmation">
                                Konfirmasi Kata Sandi
                            </Label>
                            <Input
                                id="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                value={form.data.password_confirmation}
                                onChange={(event) =>
                                    form.setData(
                                        'password_confirmation',
                                        event.target.value,
                                    )
                                }
                                aria-invalid={Boolean(
                                    form.errors.password_confirmation,
                                )}
                            />
                            <InputError
                                message={form.errors.password_confirmation}
                            />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button type="submit" disabled={form.processing}>
                            {editingUser
                                ? 'Simpan Perubahan'
                                : 'Tambah Pengguna'}
                        </Button>
                        {editingUser && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setEditingUser(null);
                                    form.reset();
                                    form.clearErrors();
                                }}
                            >
                                Batal
                            </Button>
                        )}
                    </div>
                </form>

                <section className="overflow-x-auto rounded-lg border p-4">
                    <table className="w-full min-w-[620px] text-left text-sm">
                        <thead>
                            <tr className="border-b text-muted-foreground">
                                <th className="px-3 py-2">Nama</th>
                                <th className="px-3 py-2">Email</th>
                                <th className="px-3 py-2">Role</th>
                                <th className="px-3 py-2">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => {
                                const isCurrentUser = user.id === auth.user?.id;

                                return (
                                    <tr
                                        key={user.id}
                                        className="border-b last:border-0"
                                    >
                                        <td className="px-3 py-3">
                                            {user.name}
                                        </td>
                                        <td className="px-3 py-3">
                                            {user.email}
                                        </td>
                                        <td className="px-3 py-3 capitalize">
                                            {user.role}
                                        </td>
                                        <td className="px-3 py-3">
                                            <div className="flex gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        editUser(user)
                                                    }
                                                >
                                                    Ubah
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="destructive"
                                                    disabled={isCurrentUser}
                                                    onClick={() =>
                                                        deleteUser(user)
                                                    }
                                                >
                                                    Hapus
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </section>
            </main>
        </>
    );
}
