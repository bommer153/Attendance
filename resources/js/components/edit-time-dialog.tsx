import { Form } from '@inertiajs/react';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { update } from '@/actions/App/Http/Controllers/AttendanceController';
import Field from '@/components/field';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/format';
import type { AttendanceRow } from '@/types';

export default function EditTimeDialog({
    employee,
    date,
    attendance,
}: {
    employee: { id: number; name: string };
    date: string;
    attendance: AttendanceRow | null;
}) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 print:hidden"
                    aria-label={`Edit ${employee.name}, ${date}`}
                >
                    <Pencil />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>{employee.name}</DialogTitle>
                <DialogDescription>
                    {attendance ? 'Edit' : 'Add'} the time for{' '}
                    {formatDate(date)}. The change, your name and the reason are
                    logged.
                </DialogDescription>
                <Form
                    {...update.form({ employee: employee.id, date })}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="grid gap-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <Field label="Time in" error={errors.time_in}>
                                <Input
                                    type="datetime-local"
                                    name="time_in"
                                    required
                                    defaultValue={
                                        attendance?.time_in ?? `${date}T08:00`
                                    }
                                />
                            </Field>
                            <Field
                                label="Time out (leave empty if none)"
                                error={errors.time_out}
                            >
                                <Input
                                    type="datetime-local"
                                    name="time_out"
                                    defaultValue={attendance?.time_out ?? ''}
                                />
                            </Field>
                            <Field label="Reason" error={errors.reason}>
                                <Input
                                    name="reason"
                                    required
                                    maxLength={255}
                                    placeholder="Forgot to time out"
                                />
                            </Field>
                            <Button disabled={processing}>Save time</Button>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
