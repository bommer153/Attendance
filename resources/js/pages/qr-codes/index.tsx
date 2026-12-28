import { Head } from '@inertiajs/react';
import { Printer, QrCode as QrIcon } from 'lucide-react';
import { useState } from 'react';
import { index } from '@/actions/App/Http/Controllers/QrCodeController';
import EmployeeFilters from '@/components/employee-filters';
import EmptyState from '@/components/empty-state';
import FilterBar from '@/components/filter-bar';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import QrCode from '@/components/qr-code';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Filters, Paginated } from '@/types';

type Props = {
    filters: Filters;
    departments: string[];
    employees: Paginated<{
        id: number;
        name: string;
        department: string;
        qr_svg: string;
    }>;
};

export default function QrCodes({ filters, departments, employees }: Props) {
    const [skipped, setSkipped] = useState<number[]>([]);
    const printing = employees.data.filter(
        ({ id }) => !skipped.includes(id),
    ).length;

    return (
        <>
            <Head title="QR codes" />

            <PageHeader
                title="QR codes"
                description="Untick a card to leave it out of the print."
            >
                <Button
                    disabled={printing === 0}
                    onClick={() => window.print()}
                >
                    <Printer /> Print {printing}{' '}
                    {printing === 1 ? 'card' : 'cards'}
                </Button>
            </PageHeader>

            <FilterBar
                action={index.url()}
                active={!!(filters.search || filters.department)}
            >
                <EmployeeFilters filters={filters} departments={departments} />
            </FilterBar>

            <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4 print:grid-cols-3">
                {employees.data.map((employee) => {
                    const skip = skipped.includes(employee.id);

                    return (
                        <label
                            key={employee.id}
                            className={cn(
                                'relative flex cursor-pointer break-inside-avoid flex-col items-center overflow-hidden rounded-xl border bg-white text-center text-sm text-navy shadow-xs',
                                skip && 'opacity-40 print:hidden',
                            )}
                        >
                            <span className="w-full bg-seal-red py-2.5 text-xs font-semibold text-white [print-color-adjust:exact]">
                                Taguig City University
                            </span>
                            <span className="h-1 w-full bg-gold [print-color-adjust:exact]" />
                            <input
                                type="checkbox"
                                aria-label={`Print ${employee.name}`}
                                className="absolute top-2.5 left-3 size-4 accent-gold print:hidden"
                                checked={!skip}
                                onChange={() =>
                                    setSkipped(
                                        skip
                                            ? skipped.filter(
                                                  (id) => id !== employee.id,
                                              )
                                            : [...skipped, employee.id],
                                    )
                                }
                            />
                            <span className="flex flex-col items-center p-4">
                                <QrCode svg={employee.qr_svg} />
                                <span className="mt-3 text-base font-semibold">
                                    {employee.name}
                                </span>
                                {employee.department}
                            </span>
                        </label>
                    );
                })}
            </div>
            {employees.data.length === 0 && (
                <EmptyState
                    icon={QrIcon}
                    title="No employees found"
                    description="Check the spelling, or clear the filters."
                />
            )}
            <Pagination page={employees} />
        </>
    );
}

QrCodes.layout = {
    breadcrumbs: [{ title: 'QR codes', href: index() }],
};
