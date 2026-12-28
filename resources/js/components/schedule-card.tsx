import { router, useForm } from '@inertiajs/react';
import { CalendarClock, CalendarPlus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import {
    destroy,
    store,
} from '@/actions/App/Http/Controllers/ScheduleController';
import ConfirmButton from '@/components/confirm-button';
import EmptyState from '@/components/empty-state';
import Field from '@/components/field';
import InputError from '@/components/input-error';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { formatDate, formatTime } from '@/lib/format';

type Block = { day: number; time_in: string; time_out: string };
export type Schedule = { effective_from: string; blocks: Block[] };

const days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
];
const fullTime: Block[] = [1, 2, 3, 4, 5].map((day) => ({
    day,
    time_in: '08:00',
    time_out: '17:00',
}));
const clock = (time: string) => formatTime(`0000-00-00T${time}`);

function ScheduleDialog({
    employeeId,
    blocks,
}: {
    employeeId: number;
    blocks: Block[];
}) {
    const [open, setOpen] = useState(false);
    const form = useForm<Schedule>({ effective_from: '', blocks });
    const errors = form.errors as Record<string, string | undefined>;

    function setBlock(position: number, change: Partial<Block>) {
        form.setData(
            'blocks',
            form.data.blocks.map((block, i) =>
                i === position ? { ...block, ...change } : block,
            ),
        );
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(store.url(employeeId), {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        });
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm">
                    <CalendarPlus /> Set schedule
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
                <DialogTitle>Set schedule</DialogTitle>
                <DialogDescription>
                    Days before the start date keep their old schedule. Using
                    the start date of an existing schedule replaces it.
                </DialogDescription>
                <form onSubmit={submit} className="space-y-4">
                    <Field
                        label="Starts on"
                        error={errors.effective_from}
                        className="w-48"
                    >
                        <Input
                            type="date"
                            required
                            value={form.data.effective_from}
                            onChange={(event) =>
                                form.setData(
                                    'effective_from',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    <div className="space-y-2">
                        {form.data.blocks.map((block, i) => (
                            <div key={i} className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <NativeSelect
                                        aria-label="Day"
                                        value={block.day}
                                        onChange={(event) =>
                                            setBlock(i, {
                                                day: Number(event.target.value),
                                            })
                                        }
                                    >
                                        {days.map((day, d) => (
                                            <option key={day} value={d + 1}>
                                                {day}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                    <Input
                                        type="time"
                                        aria-label="Start"
                                        required
                                        value={block.time_in}
                                        onChange={(event) =>
                                            setBlock(i, {
                                                time_in: event.target.value,
                                            })
                                        }
                                    />
                                    <Input
                                        type="time"
                                        aria-label="End"
                                        required
                                        value={block.time_out}
                                        onChange={(event) =>
                                            setBlock(i, {
                                                time_out: event.target.value,
                                            })
                                        }
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Remove this time"
                                        onClick={() =>
                                            form.setData(
                                                'blocks',
                                                form.data.blocks.filter(
                                                    (_, other) => other !== i,
                                                ),
                                            )
                                        }
                                    >
                                        <X />
                                    </Button>
                                </div>
                                <InputError
                                    message={
                                        errors[`blocks.${i}.time_in`] ??
                                        errors[`blocks.${i}.time_out`]
                                    }
                                />
                            </div>
                        ))}
                    </div>
                    <InputError message={errors.blocks} />
                    <div className="flex justify-between">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                form.setData('blocks', [
                                    ...form.data.blocks,
                                    {
                                        day: form.data.blocks.at(-1)?.day ?? 1,
                                        time_in: '',
                                        time_out: '',
                                    },
                                ])
                            }
                        >
                            <Plus /> Add time
                        </Button>
                        <Button disabled={form.processing}>
                            Save schedule
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function ScheduleCard({
    employeeId,
    schedules,
    today,
}: {
    employeeId: number;
    schedules: Schedule[];
    today: string;
}) {
    // Newest first, so the first one that has started is in effect.
    const current = schedules.find(
        ({ effective_from }) => effective_from <= today,
    );

    return (
        <Card>
            <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold">Weekly schedule</h2>
                    <ScheduleDialog
                        employeeId={employeeId}
                        blocks={schedules[0]?.blocks ?? fullTime}
                    />
                </div>

                {schedules.map((schedule) => (
                    <section
                        key={schedule.effective_from}
                        className="space-y-3"
                    >
                        <div className="flex items-center gap-3 text-sm">
                            <span className="font-medium">
                                From {formatDate(schedule.effective_from)}
                            </span>
                            {schedule === current ? (
                                <StatusBadge tone="good">Current</StatusBadge>
                            ) : (
                                <StatusBadge>
                                    {schedule.effective_from > today
                                        ? 'Upcoming'
                                        : 'Past'}
                                </StatusBadge>
                            )}
                            <ConfirmButton
                                className="ml-auto"
                                title="Delete this schedule?"
                                description={`The schedule from ${formatDate(schedule.effective_from)} will be removed, and late and undertime for its days will be recalculated.`}
                                action="Delete schedule"
                                onConfirm={() =>
                                    router.delete(
                                        destroy.url({
                                            employee: employeeId,
                                            effectiveFrom:
                                                schedule.effective_from,
                                        }),
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                Delete
                            </ConfirmButton>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-4 xl:grid-cols-7">
                            {days.map((day, d) => {
                                const blocks = schedule.blocks.filter(
                                    (block) => block.day === d + 1,
                                );

                                return (
                                    <div
                                        key={day}
                                        className="rounded-lg border p-2 text-center text-xs"
                                    >
                                        <p className="mb-2 font-medium text-muted-foreground">
                                            {day.slice(0, 3)}
                                        </p>
                                        {blocks.map((block) => (
                                            <p
                                                key={block.time_in}
                                                className="mb-1 rounded-md bg-primary/10 px-1 py-1.5 font-medium text-primary tabular-nums"
                                            >
                                                {clock(block.time_in)}
                                                <br />
                                                {clock(block.time_out)}
                                            </p>
                                        ))}
                                        {blocks.length === 0 && (
                                            <p className="py-1.5 text-muted-foreground">
                                                Off
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                ))}

                {schedules.length === 0 && (
                    <EmptyState
                        icon={CalendarClock}
                        title="No schedule yet"
                        description="Late and undertime are computed once a schedule is set."
                    />
                )}
            </CardContent>
        </Card>
    );
}
