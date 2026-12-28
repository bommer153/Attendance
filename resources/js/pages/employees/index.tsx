import { Form, Head, Link, usePage } from '@inertiajs/react';
import { CalendarClock, Dices, Plus, UserSearch } from 'lucide-react';
import { useRef } from 'react';
import {
    index,
    show,
    store,
    timesheet,
} from '@/actions/App/Http/Controllers/EmployeeController';
import EmployeeFields from '@/components/employee-fields';
import EmployeeFilters from '@/components/employee-filters';
import EmptyState from '@/components/empty-state';
import Field from '@/components/field';
import FilterBar from '@/components/filter-bar';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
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
import { Table, Td, Th } from '@/components/ui/table';
import type { EmployeeSummary, Filters, Option, Paginated } from '@/types';

type Props = {
    filters: Filters;
    departments: string[];
    types: Option[];
    employees: Paginated<EmployeeSummary>;
};

function AddEmployee({ types }: { types: Option[] }) {
    const qrCode = useRef<HTMLInputElement>(null);

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button>
                    <Plus /> Add employee
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl">
                <DialogTitle>Add employee</DialogTitle>
                <DialogDescription>
                    Scan an existing ID into the QR code field, or generate a
                    new number.
                </DialogDescription>
                <Form {...store.form()} className="grid gap-4 sm:grid-cols-2">
                    {({ errors, processing }) => (
                        <>
                            <EmployeeFields types={types} errors={errors} />
                            <Field label="QR code" error={errors.qr_code}>
                                <span className="flex gap-2">
                                    <Input
                                        name="qr_code"
                                        required
                                        ref={qrCode}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        aria-label="Generate QR code"
                                        title="Generate QR code"
                                        onClick={() => {
                                            if (qrCode.current) {
                                                qrCode.current.value = String(
                                                    Math.floor(
                                                        1000000 +
                                                            Math.random() *
                                                                9000000,
                                                    ),
                                                );
                                            }
                                        }}
                                    >
                                        <Dices />
                                    </Button>
                                </span>
                            </Field>
                            <Button
                                className="sm:col-span-2"
                                disabled={processing}
                            >
                                Add employee
                            </Button>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

export default function EmployeesIndex({
    filters,
    departments,
    types,
    employees,
}: Props) {
    const { can } = usePage().props.auth;

    return (
        <>
            <Head title="Employees" />

            <PageHeader
                title="Employees"
                description="Profiles, schedules and time records. Scan an ID into the search box to open that employee."
            >
                {can.employees && <AddEmployee types={types} />}
            </PageHeader>

            <FilterBar
                action={index.url()}
                active={
                    !!(filters.search || filters.department || filters.type)
                }
            >
                <EmployeeFilters
                    filters={filters}
                    departments={departments}
                    types={types}
                    placeholder="Name, or scan an ID"
                />
            </FilterBar>

            <Table>
                <thead>
                    <tr>
                        <Th>Employee</Th>
                        <Th>Position</Th>
                        <Th>
                            <span className="sr-only">Actions</span>
                        </Th>
                    </tr>
                </thead>
                <tbody>
                    {employees.data.map((employee) => (
                        <tr key={employee.id}>
                            <Td>
                                <Person
                                    name={employee.name}
                                    detail={employee.department}
                                    href={show(employee.id)}
                                />
                            </Td>
                            <Td>
                                <StatusBadge>{employee.type}</StatusBadge>
                            </Td>
                            <Td className="text-right whitespace-nowrap">
                                {employee.can_manage_attendance && (
                                    <Button asChild variant="ghost" size="sm">
                                        <Link href={timesheet(employee.id)}>
                                            <CalendarClock /> Timesheet
                                        </Link>
                                    </Button>
                                )}
                            </Td>
                        </tr>
                    ))}
                    {employees.data.length === 0 && (
                        <tr>
                            <Td colSpan={3}>
                                <EmptyState
                                    icon={UserSearch}
                                    title="No employees found"
                                    description="Check the spelling, or clear the filters."
                                />
                            </Td>
                        </tr>
                    )}
                </tbody>
            </Table>
            <Pagination page={employees} />
        </>
    );
}

EmployeesIndex.layout = {
    breadcrumbs: [{ title: 'Employees', href: index() }],
};
