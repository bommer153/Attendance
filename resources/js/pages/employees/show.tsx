import { Form, Head, Link, usePage } from '@inertiajs/react';
import { CalendarClock, User } from 'lucide-react';
import {
    index,
    photo,
    timesheet,
    update,
    updatePhoto,
} from '@/actions/App/Http/Controllers/EmployeeController';
import DevicesCard from '@/components/devices-card';
import EmployeeFields from '@/components/employee-fields';
import type { EmployeeValues } from '@/components/employee-fields';
import InputError from '@/components/input-error';
import PageHeader from '@/components/page-header';
import QrCode from '@/components/qr-code';
import ScheduleCard from '@/components/schedule-card';
import type { Schedule } from '@/components/schedule-card';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { Device, EmployeeSummary, Option } from '@/types';

type Props = {
    employee: EmployeeSummary &
        EmployeeValues & { qr_code: string; qr_svg: string };
    types: Option[];
    devices: Device[] | null;
    schedules: Schedule[] | null;
    today: string;
};

export default function EmployeeShow({
    employee,
    types,
    devices,
    schedules,
    today,
}: Props) {
    const { can } = usePage().props.auth;

    return (
        <>
            <Head title={employee.name} />

            <PageHeader title={employee.name} description={employee.department}>
                {employee.can_manage_attendance && (
                    <Button asChild>
                        <Link href={timesheet(employee.id)}>
                            <CalendarClock /> View timesheet
                        </Link>
                    </Button>
                )}
            </PageHeader>

            <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
                <Card>
                    <CardContent className="grid justify-items-center gap-5 text-center">
                        {employee.has_photo ? (
                            <img
                                src={photo.url(employee.id)}
                                alt={employee.name}
                                className="size-40 rounded-xl object-cover"
                            />
                        ) : (
                            <span className="grid size-40 place-items-center rounded-xl bg-muted text-muted-foreground">
                                <User className="size-16" aria-hidden />
                            </span>
                        )}
                        <StatusBadge tone="info">{employee.type}</StatusBadge>
                        {can.employees && (
                            <Form
                                {...updatePhoto.form(employee.id)}
                                options={{ preserveScroll: true }}
                                resetOnSuccess
                                className="w-full space-y-2"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <Input
                                            type="file"
                                            name="photo"
                                            accept="image/jpeg,image/png"
                                            aria-label="Photo"
                                            required
                                        />
                                        <InputError message={errors.photo} />
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="w-full"
                                            disabled={processing}
                                        >
                                            Upload photo
                                        </Button>
                                    </>
                                )}
                            </Form>
                        )}
                        <div className="w-full space-y-2 border-t pt-5">
                            <div className="mx-auto w-fit rounded-lg border bg-white p-2">
                                <QrCode svg={employee.qr_svg} />
                            </div>
                            <p className="font-mono text-sm">
                                {employee.qr_code}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <div className="min-w-0 space-y-6">
                    <Card>
                        <CardContent>
                            <h2 className="mb-4 font-semibold">Details</h2>
                            <Form
                                {...update.form(employee.id)}
                                options={{ preserveScroll: true }}
                            >
                                {({ errors, processing, isDirty }) => (
                                    <fieldset
                                        disabled={!can.employees}
                                        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                                    >
                                        <EmployeeFields
                                            values={employee}
                                            types={types}
                                            errors={errors}
                                        />
                                        {can.employees && (
                                            <Button
                                                className="self-end"
                                                disabled={
                                                    processing || !isDirty
                                                }
                                            >
                                                Save changes
                                            </Button>
                                        )}
                                    </fieldset>
                                )}
                            </Form>
                        </CardContent>
                    </Card>

                    {schedules && (
                        <ScheduleCard
                            key={employee.id}
                            employeeId={employee.id}
                            schedules={schedules}
                            today={today}
                        />
                    )}
                    {devices && (
                        <DevicesCard
                            employeeId={employee.id}
                            devices={devices}
                        />
                    )}
                </div>
            </div>
        </>
    );
}

EmployeeShow.layout = {
    breadcrumbs: [
        { title: 'Employees', href: index() },
        { title: 'Profile', href: '#' },
    ],
};
