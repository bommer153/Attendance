import { Form, Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import {
    destroy,
    index,
    store,
} from '@/actions/App/Http/Controllers/AllowedIpController';
import ConfirmButton from '@/components/confirm-button';
import Field from '@/components/field';
import InputError from '@/components/input-error';
import PageHeader from '@/components/page-header';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, Td, Th } from '@/components/ui/table';

type Props = {
    ips: { id: number; ip_address: string; label: string | null }[];
    currentIp: string;
    errors: { ip?: string };
};

export default function AllowedIps({ ips, currentIp, errors }: Props) {
    return (
        <>
            <Head title="Allowed IPs" />

            <PageHeader
                title="Allowed IPs"
                description={`Only these devices can open the system, including the kiosks. The server is always allowed. You are using ${currentIp}.`}
            />

            <Form
                {...store.form()}
                resetOnSuccess
                className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-xs"
            >
                {({ errors: formErrors, processing }) => (
                    <>
                        <Field
                            label="Device or owner"
                            error={formErrors.label}
                            className="min-w-56 flex-1"
                        >
                            <Input
                                name="label"
                                required
                                placeholder="Main gate kiosk"
                            />
                        </Field>
                        <Field
                            label="IP address"
                            error={formErrors.ip_address}
                            className="min-w-48 flex-1"
                        >
                            <Input
                                name="ip_address"
                                required
                                placeholder="172.16.0.10"
                            />
                        </Field>
                        <Button disabled={processing}>
                            <Plus /> Allow device
                        </Button>
                    </>
                )}
            </Form>
            <InputError message={errors.ip} />

            <Table>
                <thead>
                    <tr>
                        <Th>Device or owner</Th>
                        <Th>IP address</Th>
                        <Th>
                            <span className="sr-only">Actions</span>
                        </Th>
                    </tr>
                </thead>
                <tbody>
                    {ips.map((ip) => (
                        <tr key={ip.id}>
                            <Td className="font-medium">
                                {ip.label}{' '}
                                {ip.ip_address === currentIp && (
                                    <StatusBadge tone="info">
                                        This device
                                    </StatusBadge>
                                )}
                            </Td>
                            <Td className="font-mono">{ip.ip_address}</Td>
                            <Td className="py-1.5 text-right">
                                <ConfirmButton
                                    title={`Block ${ip.label ?? ip.ip_address}?`}
                                    description={`${ip.ip_address} will no longer be able to open the system.`}
                                    action="Block device"
                                    onConfirm={() =>
                                        router.delete(destroy.url(ip.id), {
                                            preserveScroll: true,
                                        })
                                    }
                                >
                                    Remove
                                </ConfirmButton>
                            </Td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        </>
    );
}

AllowedIps.layout = {
    breadcrumbs: [{ title: 'Allowed IPs', href: index() }],
};
