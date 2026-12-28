import { Head, Link } from '@inertiajs/react';
import {
    CalendarX2,
    CircleAlert,
    ClockAlert,
    Download,
    FileSpreadsheet,
    Images,
    Timer,
    UserCheck,
    UserX,
} from 'lucide-react';
import { useState } from 'react';
import {
    exportMethod,
    exportMonth,
    index,
} from '@/actions/App/Http/Controllers/AttendanceController';
import AttendanceStatus from '@/components/attendance-status';
import EditTimeDialog from '@/components/edit-time-dialog';
import EmployeeFilters from '@/components/employee-filters';
import EmptyState from '@/components/empty-state';
import Field from '@/components/field';
import FilterBar from '@/components/filter-bar';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import Person from '@/components/person';
import SnapPhoto from '@/components/snap-photo';
import StatCard from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, Td, Th } from '@/components/ui/table';
import { formatDate, formatMinutes, formatTime, shiftDate } from '@/lib/format';
import { timesheet } from '@/routes/employees';
import type { AttendanceRow, Filters, Option, Paginated } from '@/types';

type Props = {
    filters: Filters & { from: string; to: string };
    departments: string[];
    types: Option[];
    today: string;
    summary: {
        present: number;
        late: number;
        no_time_out: number;
        not_in: number;
        scheduled: number;
    } | null;
    attendances: Paginated<
        AttendanceRow & {
            employee: { id: number; name: string; department: string };
        }
    >;
};

export default function AttendanceIndex({
    filters,
    departments,
    types,
    today,
    summary,
    attendances,
}: Props) {
    const [showPhotos, setShowPhotos] = useState(false);
    const isToday = filters.from === today && filters.to === today;
    const month = filters.from.slice(0, 7);
    const yesterday = shiftDate(today, -1);
    const presets = [
        { label: 'Today', from: today, to: today },
        { label: 'Yesterday', from: yesterday, to: yesterday },
        { label: 'This month', from: `${today.slice(0, 7)}-01`, to: today },
    ];

    return (
        <>
            <Head title="Attendance" />

            <PageHeader
                title="Attendance"
                description={
                    filters.from === filters.to
                        ? `${isToday ? 'Today, ' : ''}${formatDate(filters.from)}`
                        : `${formatDate(filters.from)} to ${formatDate(filters.to)}`
                }
            >
                <Button
                    variant="outline"
                    aria-pressed={showPhotos}
                    onClick={() => setShowPhotos(!showPhotos)}
                >
                    <Images /> {showPhotos ? 'Hide photos' : 'Show photos'}
                </Button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button>
                            <Download /> Export
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                            <a href={exportMethod.url({ query: filters })}>
                                <FileSpreadsheet /> This list
                            </a>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <a
                                href={exportMonth.url({
                                    query: {
                                        month,
                                        department: filters.department,
                                        type: filters.type,
                                    },
                                })}
                            >
                                <FileSpreadsheet /> Whole month ({month})
                            </a>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </PageHeader>

            <div className="flex flex-wrap gap-2" aria-label="Quick dates">
                {presets.map(({ label, from, to }) => (
                    <Button
                        key={label}
                        asChild
                        size="sm"
                        variant={
                            filters.from === from && filters.to === to
                                ? 'default'
                                : 'outline'
                        }
                    >
                        <Link
                            href={index({ query: { ...filters, from, to } })}
                            preserveScroll
                        >
                            {label}
                        </Link>
                    </Button>
                ))}
            </div>

            <FilterBar
                key={`${filters.from}${filters.to}`}
                action={index.url()}
                active={
                    !isToday ||
                    !!(filters.search || filters.department || filters.type)
                }
            >
                {(errors) => (
                    <>
                        <Field
                            label="From"
                            error={errors.from}
                            className="w-[calc(50%-0.375rem)] sm:w-auto"
                        >
                            <Input
                                type="date"
                                className="px-2 text-sm sm:px-3"
                                name="from"
                                defaultValue={filters.from}
                            />
                        </Field>
                        <Field
                            label="To"
                            error={errors.to}
                            className="w-[calc(50%-0.375rem)] sm:w-auto"
                        >
                            <Input
                                type="date"
                                className="px-2 text-sm sm:px-3"
                                name="to"
                                defaultValue={filters.to}
                            />
                        </Field>
                        <EmployeeFilters
                            filters={filters}
                            departments={departments}
                            types={types}
                        />
                    </>
                )}
            </FilterBar>

            {summary && (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                    <StatCard
                        icon={UserCheck}
                        tone="good"
                        label="Present"
                        value={summary.present}
                        hint={`${summary.scheduled} scheduled`}
                    />
                    <StatCard
                        icon={ClockAlert}
                        tone="warning"
                        label="Late"
                        value={summary.late}
                        hint="After scheduled start"
                    />
                    <StatCard
                        icon={isToday ? Timer : CircleAlert}
                        tone={isToday ? 'info' : 'bad'}
                        label={isToday ? 'Still in' : 'No time out'}
                        value={summary.no_time_out}
                        hint={isToday ? 'Not timed out yet' : 'Needs checking'}
                    />
                    <StatCard
                        icon={UserX}
                        label={isToday ? 'Not in yet' : 'No record'}
                        value={summary.not_in}
                        hint="Scheduled, but no scan"
                    />
                </div>
            )}

            <Table>
                <thead>
                    <tr>
                        <Th>Employee</Th>
                        <Th>Date</Th>
                        <Th>Time in</Th>
                        <Th>Time out</Th>
                        <Th>Total</Th>
                        <Th>Status</Th>
                        <Th>
                            <span className="sr-only">Edit</span>
                        </Th>
                    </tr>
                </thead>
                <tbody>
                    {attendances.data.map((row) => (
                        <tr key={row.id}>
                            <Td>
                                <Person
                                    name={row.employee.name}
                                    detail={row.employee.department}
                                    href={timesheet(row.employee.id, {
                                        query: { month: row.date.slice(0, 7) },
                                    })}
                                />
                            </Td>
                            <Td className="whitespace-nowrap">
                                {formatDate(row.date)}
                            </Td>
                            <Td className="whitespace-nowrap">
                                {formatTime(row.time_in)}
                                {row.has_photo_in && (
                                    <SnapPhoto
                                        attendanceId={row.id}
                                        type="in"
                                        name={row.employee.name}
                                        thumbnail={showPhotos}
                                    />
                                )}
                            </Td>
                            <Td className="whitespace-nowrap">
                                {formatTime(row.time_out)}
                                {row.has_photo_out && (
                                    <SnapPhoto
                                        attendanceId={row.id}
                                        type="out"
                                        name={row.employee.name}
                                        thumbnail={showPhotos}
                                    />
                                )}
                            </Td>
                            <Td className="whitespace-nowrap">
                                {row.time_out ? formatMinutes(row.worked) : '-'}
                            </Td>
                            <Td>
                                <AttendanceStatus
                                    attendance={row}
                                    isToday={row.date === today}
                                />
                            </Td>
                            <Td className="text-right">
                                <EditTimeDialog
                                    employee={row.employee}
                                    date={row.date}
                                    attendance={row}
                                />
                            </Td>
                        </tr>
                    ))}
                    {attendances.data.length === 0 && (
                        <tr>
                            <Td colSpan={7}>
                                <EmptyState
                                    icon={CalendarX2}
                                    title="No attendance found"
                                    description="Nobody has scanned for these dates and filters."
                                />
                            </Td>
                        </tr>
                    )}
                </tbody>
            </Table>
            <Pagination page={attendances} />
        </>
    );
}

AttendanceIndex.layout = {
    breadcrumbs: [{ title: 'Attendance', href: index() }],
};
