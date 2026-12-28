import { Head } from '@inertiajs/react';
import { Download, MonitorSmartphone, MonitorX } from 'lucide-react';
import {
    exportMethod,
    index,
} from '@/actions/App/Http/Controllers/DeviceController';
import EmployeeFilters from '@/components/employee-filters';
import EmptyState from '@/components/empty-state';
import FilterBar from '@/components/filter-bar';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import Person from '@/components/person';
import StatCard from '@/components/stat-card';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Table, Td, Th } from '@/components/ui/table';
import { show } from '@/routes/employees';
import type { Device, Filters, Option, Paginated } from '@/types';

type Props = {
    filters: Filters;
    departments: string[];
    types: Option[];
    active: number;
    inactive: number;
    employees: Paginated<{
        id: number;
        name: string;
        type: string;
        department: string;
        devices: Device[];
    }>;
};

export default function DevicesIndex({
    filters,
    departments,
    types,
    active,
    inactive,
    employees,
}: Props) {
    return (
        <>
            <Head title="Devices" />

            <PageHeader
                title="Devices"
                description="Registered employee devices. Open an employee to add or change one."
            >
                <Button asChild>
                    <a href={exportMethod.url({ query: filters })}>
                        <Download /> Export
                    </a>
                </Button>
            </PageHeader>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <StatCard
                    icon={MonitorSmartphone}
                    tone="good"
                    label="Active devices"
                    value={active}
                />
                <StatCard
                    icon={MonitorX}
                    label="Inactive devices"
                    value={inactive}
                />
            </div>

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
                    placeholder="Name or MAC address"
                />
            </FilterBar>

            <Table>
                <thead>
                    <tr>
                        <Th>Employee</Th>
                        <Th>Position</Th>
                        <Th>Devices</Th>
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
                            <Td className="space-y-1">
                                {employee.devices.map((device) => (
                                    <div
                                        key={device.id}
                                        className="flex flex-wrap items-center gap-2"
                                    >
                                        <span className="font-medium">
                                            {device.name}
                                        </span>
                                        <span className="font-mono text-xs text-muted-foreground">
                                            {device.mac_address}
                                        </span>
                                        <StatusBadge
                                            tone={
                                                device.is_active
                                                    ? 'good'
                                                    : 'neutral'
                                            }
                                        >
                                            {device.is_active
                                                ? 'Active'
                                                : 'Inactive'}
                                        </StatusBadge>
                                    </div>
                                ))}
                                {employee.devices.length === 0 && (
                                    <span className="text-muted-foreground">
                                        No device
                                    </span>
                                )}
                            </Td>
                        </tr>
                    ))}
                    {employees.data.length === 0 && (
                        <tr>
                            <Td colSpan={3}>
                                <EmptyState
                                    icon={MonitorX}
                                    title="No matches"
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

DevicesIndex.layout = {
    breadcrumbs: [{ title: 'Devices', href: index() }],
};
