import { Form, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import {
    destroy,
    store,
    update,
} from '@/actions/App/Http/Controllers/DeviceController';
import ConfirmButton from '@/components/confirm-button';
import Field from '@/components/field';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { Device } from '@/types';

export default function DevicesCard({
    employeeId,
    devices,
}: {
    employeeId: number;
    devices: Device[];
}) {
    return (
        <Card>
            <CardContent className="space-y-4">
                <h2 className="font-semibold">Devices</h2>
                <ul className="divide-y">
                    {devices.map((device) => (
                        <li
                            key={device.id}
                            className="flex flex-wrap items-center gap-3 py-3 text-sm"
                        >
                            <span className="grid min-w-40 flex-1">
                                <span className="font-medium">
                                    {device.name}
                                </span>
                                <span className="font-mono text-xs text-muted-foreground">
                                    {device.mac_address}
                                </span>
                            </span>
                            <StatusBadge
                                tone={device.is_active ? 'good' : 'neutral'}
                            >
                                {device.is_active ? 'Active' : 'Inactive'}
                            </StatusBadge>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                    router.patch(
                                        update.url(device.id),
                                        { is_active: !device.is_active },
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                {device.is_active ? 'Deactivate' : 'Activate'}
                            </Button>
                            <ConfirmButton
                                title={`Delete ${device.name}?`}
                                description={`${device.mac_address} will be removed from this employee.`}
                                action="Delete device"
                                onConfirm={() =>
                                    router.delete(destroy.url(device.id), {
                                        preserveScroll: true,
                                    })
                                }
                            >
                                Delete
                            </ConfirmButton>
                        </li>
                    ))}
                    {devices.length === 0 && (
                        <li className="py-3 text-sm text-muted-foreground">
                            No devices registered.
                        </li>
                    )}
                </ul>
                <Form
                    {...store.form(employeeId)}
                    options={{ preserveScroll: true }}
                    resetOnSuccess
                    className="flex flex-wrap items-end gap-3 border-t pt-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <Field
                                label="Device"
                                error={errors.name}
                                className="flex-1"
                            >
                                <Input
                                    name="name"
                                    required
                                    placeholder="Laptop"
                                />
                            </Field>
                            <Field
                                label="MAC address"
                                error={errors.mac_address}
                                className="flex-1"
                            >
                                <Input
                                    name="mac_address"
                                    required
                                    placeholder="00:1A:2B:3C:4D:5E"
                                />
                            </Field>
                            <Button variant="outline" disabled={processing}>
                                <Plus /> Add device
                            </Button>
                        </>
                    )}
                </Form>
            </CardContent>
        </Card>
    );
}
