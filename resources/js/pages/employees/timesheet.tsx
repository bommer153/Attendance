import { Head, Link, router } from '@inertiajs/react';
import {
    CalendarCheck,
    ChevronLeft,
    ChevronRight,
    ClockAlert,
    History,
    LogOut,
    Printer,
    Timer,
} from 'lucide-react';
import { useState } from 'react';
import {
    index,
    show,
    timesheet,
} from '@/actions/App/Http/Controllers/EmployeeController';
import AttendanceStatus from '@/components/attendance-status';
import EditTimeDialog from '@/components/edit-time-dialog';
import PageHeader from '@/components/page-header';
import SnapPhoto from '@/components/snap-photo';
import StatCard from '@/components/stat-card';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, Td, Th } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    describeTimes,
    formatDate,
    formatMinutes,
    formatTime,
    shiftDate,
} from '@/lib/format';
import type { Times } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ActivityRow, AttendanceRow, EmployeeSummary } from '@/types';

type Day = {
    date: string;
    label: string;
    half: 1 | 2;
    shift: string | null;
    is_today: boolean;
    editable: boolean;
    attendance: AttendanceRow | null;
};

type Props = {
    employee: EmployeeSummary;
    month: string;
    monthLabel: string;
    days: Day[];
    previousId: number | null;
    nextId: number | null;
    edits: ActivityRow[];
};

export default function Timesheet({
    employee,
    month,
    monthLabel,
    days,
    previousId,
    nextId,
    edits,
}: Props) {
    const [half, setHalf] = useState('all');
    const shown = days.filter(
        (day) => half === 'all' || String(day.half) === half,
    );
    const total = (key: 'worked' | 'late' | 'undertime') =>
        shown.reduce((sum, day) => sum + (day.attendance?.[key] ?? 0), 0);
    const present = shown.filter((day) => day.attendance).length;
    const period = `${monthLabel}${half === '1' ? ', days 1 to 15' : half === '2' ? ', day 16 onwards' : ''}`;

    const goToMonth = (value: string) =>
        value &&
        router.get(
            timesheet.url(employee.id),
            { month: value },
            { preserveState: true, preserveScroll: true },
        );

    return (
        <>
            <Head title={`${employee.name}, ${monthLabel}`} />

            <PageHeader
                title={employee.name}
                description={`${employee.type}, ${employee.department}`}
            >
                <Button asChild variant="outline">
                    <Link href={show(employee.id)}>Profile</Link>
                </Button>
                {previousId && (
                    <Button asChild variant="outline">
                        <Link
                            href={timesheet(previousId, { query: { month } })}
                        >
                            <ChevronLeft /> Previous employee
                        </Link>
                    </Button>
                )}
                {nextId && (
                    <Button asChild variant="outline">
                        <Link href={timesheet(nextId, { query: { month } })}>
                            Next employee <ChevronRight />
                        </Link>
                    </Button>
                )}
            </PageHeader>

            {/* Letterhead, on paper only */}
            <div className="hidden items-center gap-4 border-b pb-3 print:flex">
                <img src="/tculogo.png" alt="" className="size-16" />
                <div className="flex-1">
                    <p className="font-semibold">Taguig City University</p>
                    <p className="text-sm">Daily Time Record, {period}</p>
                </div>
                <div className="text-right">
                    <p className="font-semibold">{employee.name}</p>
                    <p className="text-sm">
                        {employee.type}, {employee.department}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs print:hidden">
                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Previous month"
                        onClick={() => goToMonth(shiftDate(month, -1))}
                    >
                        <ChevronLeft />
                    </Button>
                    <Input
                        type="month"
                        aria-label="Month"
                        className="w-44"
                        value={month}
                        onChange={(event) => goToMonth(event.target.value)}
                    />
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Next month"
                        onClick={() => goToMonth(shiftDate(month, 1))}
                    >
                        <ChevronRight />
                    </Button>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <ToggleGroup
                        type="single"
                        variant="outline"
                        aria-label="Period"
                        value={half}
                        onValueChange={(value) => value && setHalf(value)}
                    >
                        <ToggleGroupItem value="all" className="px-3">
                            Whole month
                        </ToggleGroupItem>
                        <ToggleGroupItem value="1" className="px-3">
                            1st half
                        </ToggleGroupItem>
                        <ToggleGroupItem value="2" className="px-3">
                            2nd half
                        </ToggleGroupItem>
                    </ToggleGroup>
                    <Button onClick={() => window.print()}>
                        <Printer /> Print
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 print:hidden">
                <StatCard
                    icon={CalendarCheck}
                    tone="good"
                    label="Days present"
                    value={present}
                    hint={`${shown.filter((day) => day.shift).length} scheduled days`}
                />
                <StatCard
                    icon={Timer}
                    tone="info"
                    label="Total hours"
                    value={formatMinutes(total('worked'))}
                />
                <StatCard
                    icon={ClockAlert}
                    tone="warning"
                    label="Late"
                    value={formatMinutes(total('late'))}
                />
                <StatCard
                    icon={LogOut}
                    tone="warning"
                    label="Undertime"
                    value={formatMinutes(total('undertime'))}
                />
            </div>

            <Table>
                <thead>
                    <tr>
                        <Th>Date</Th>
                        <Th>Schedule</Th>
                        <Th>Time in</Th>
                        <Th>Time out</Th>
                        <Th>Total</Th>
                        <Th className="hidden print:table-cell">Late</Th>
                        <Th className="hidden print:table-cell">Undertime</Th>
                        <Th className="print:hidden">Status</Th>
                        <Th className="print:hidden">
                            <span className="sr-only">Edit</span>
                        </Th>
                    </tr>
                </thead>
                <tbody>
                    {shown.map((day) => {
                        const { attendance } = day;

                        return (
                            <tr
                                key={day.date}
                                className={cn(
                                    !day.shift &&
                                        !attendance &&
                                        'bg-muted/40 text-muted-foreground print:bg-transparent',
                                    day.is_today && 'bg-primary/5',
                                )}
                            >
                                <Td className="font-medium whitespace-nowrap">
                                    {day.label}
                                    {day.is_today && (
                                        <span className="ml-2 text-xs text-primary print:hidden">
                                            Today
                                        </span>
                                    )}
                                </Td>
                                <Td className="whitespace-nowrap text-muted-foreground">
                                    {day.shift ?? '-'}
                                </Td>
                                <Td className="whitespace-nowrap">
                                    {formatTime(attendance?.time_in ?? null)}
                                    {attendance?.has_photo_in && (
                                        <SnapPhoto
                                            attendanceId={attendance.id}
                                            type="in"
                                            name={employee.name}
                                        />
                                    )}
                                </Td>
                                <Td className="whitespace-nowrap">
                                    {formatTime(attendance?.time_out ?? null)}
                                    {attendance?.time_out &&
                                        attendance.time_out.slice(0, 10) !==
                                            day.date &&
                                        ' (next day)'}
                                    {attendance?.has_photo_out && (
                                        <SnapPhoto
                                            attendanceId={attendance.id}
                                            type="out"
                                            name={employee.name}
                                        />
                                    )}
                                </Td>
                                <Td className="whitespace-nowrap">
                                    {attendance?.time_out
                                        ? formatMinutes(attendance.worked)
                                        : '-'}
                                </Td>
                                <Td className="hidden print:table-cell">
                                    {formatMinutes(attendance?.late ?? null)}
                                </Td>
                                <Td className="hidden print:table-cell">
                                    {formatMinutes(
                                        attendance?.undertime ?? null,
                                    )}
                                </Td>
                                <Td className="print:hidden">
                                    {attendance ? (
                                        <AttendanceStatus
                                            attendance={attendance}
                                            isToday={day.is_today}
                                        />
                                    ) : (
                                        day.shift &&
                                        day.editable &&
                                        !day.is_today && (
                                            <StatusBadge>No record</StatusBadge>
                                        )
                                    )}
                                </Td>
                                <Td className="py-1.5 text-right print:hidden">
                                    {day.editable && (
                                        <EditTimeDialog
                                            employee={employee}
                                            date={day.date}
                                            attendance={attendance}
                                        />
                                    )}
                                </Td>
                            </tr>
                        );
                    })}
                </tbody>
                <tfoot className="hidden font-semibold print:table-row-group">
                    <tr>
                        <Td colSpan={4}>Total, {present} days present</Td>
                        <Td>{formatMinutes(total('worked'))}</Td>
                        <Td>{formatMinutes(total('late'))}</Td>
                        <Td>{formatMinutes(total('undertime'))}</Td>
                    </tr>
                </tfoot>
            </Table>

            {edits.length > 0 && (
                <Card className="print:hidden">
                    <CardContent>
                        <h2 className="mb-4 flex items-center gap-2 font-semibold">
                            <History className="size-4" aria-hidden /> Time
                            edits this month
                        </h2>
                        <ul className="space-y-4 border-l pl-5 text-sm">
                            {edits.map((edit) => (
                                <li key={edit.id}>
                                    <p className="font-medium">
                                        {formatDate(String(edit.details?.date))}
                                        : {String(edit.details?.reason)}
                                    </p>
                                    <p>
                                        <span className="text-muted-foreground line-through">
                                            {describeTimes(
                                                edit.details?.before as Times,
                                            )}
                                        </span>{' '}
                                        {describeTimes(
                                            edit.details?.after as Times,
                                        )}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {edit.user}, {edit.created_at}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            )}
        </>
    );
}

Timesheet.layout = {
    breadcrumbs: [
        { title: 'Employees', href: index() },
        { title: 'Timesheet', href: '#' },
    ],
};
