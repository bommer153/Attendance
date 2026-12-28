import { Form, Head, usePage } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import {
    index,
    store,
    update,
} from '@/actions/App/Http/Controllers/UserController';
import Field from '@/components/field';
import PageHeader from '@/components/page-header';
import Person from '@/components/person';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Table, Td, Th } from '@/components/ui/table';
import type { Option } from '@/types';

type UserRow = {
    id: number;
    name: string;
    username: string;
    role: string;
    role_label: string;
};

function UserDialog({ user, roles }: { user?: UserRow; roles: Option[] }) {
    const [open, setOpen] = useState(false);
    const isSelf = usePage().props.auth.user.id === user?.id;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant={user ? 'ghost' : 'default'}
                    size={user ? 'sm' : 'default'}
                >
                    {user ? (
                        'Edit'
                    ) : (
                        <>
                            <UserPlus /> Add user
                        </>
                    )}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>
                    {user ? `Edit ${user.name}` : 'Add user'}
                </DialogTitle>
                <DialogDescription>
                    MSU handles teaching attendance, HR handles non-teaching,
                    MIS handles everything.
                </DialogDescription>
                <Form
                    {...(user ? update.form(user.id) : store.form())}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="grid gap-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <Field label="Name" error={errors.name}>
                                <Input
                                    name="name"
                                    required
                                    defaultValue={user?.name}
                                />
                            </Field>
                            <Field label="Username" error={errors.username}>
                                <Input
                                    name="username"
                                    required
                                    autoComplete="off"
                                    defaultValue={user?.username}
                                />
                            </Field>
                            <Field label="Role" error={errors.role}>
                                <NativeSelect
                                    name="role"
                                    defaultValue={user?.role ?? 'msu'}
                                >
                                    {roles
                                        .filter(
                                            (role) =>
                                                !isSelf ||
                                                role.value === user?.role,
                                        )
                                        .map((role) => (
                                            <option
                                                key={role.value}
                                                value={role.value}
                                            >
                                                {role.label}
                                            </option>
                                        ))}
                                </NativeSelect>
                            </Field>
                            <Field
                                label={
                                    user
                                        ? 'New password (leave empty to keep)'
                                        : 'Password'
                                }
                                error={errors.password}
                            >
                                <Input
                                    type="password"
                                    name="password"
                                    required={!user}
                                    autoComplete="new-password"
                                />
                            </Field>
                            <Field label="Repeat password">
                                <Input
                                    type="password"
                                    name="password_confirmation"
                                    required={!user}
                                    autoComplete="new-password"
                                />
                            </Field>
                            <Button disabled={processing}>Save</Button>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

export default function UsersIndex({
    users,
    roles,
}: {
    users: UserRow[];
    roles: Option[];
}) {
    return (
        <>
            <Head title="Users" />
            <PageHeader
                title="Users"
                description="Staff who can log in, and what each role can handle."
            >
                <UserDialog roles={roles} />
            </PageHeader>
            <Table>
                <thead>
                    <tr>
                        <Th>User</Th>
                        <Th>Role</Th>
                        <Th>
                            <span className="sr-only">Actions</span>
                        </Th>
                    </tr>
                </thead>
                <tbody>
                    {users.map((user) => (
                        <tr key={user.id}>
                            <Td>
                                <Person
                                    name={user.name}
                                    detail={user.username}
                                />
                            </Td>
                            <Td>
                                <StatusBadge>{user.role_label}</StatusBadge>
                            </Td>
                            <Td className="text-right">
                                <UserDialog user={user} roles={roles} />
                            </Td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        </>
    );
}

UsersIndex.layout = {
    breadcrumbs: [{ title: 'Users', href: index() }],
};
