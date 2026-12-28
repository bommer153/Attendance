import { Search } from 'lucide-react';
import Field from '@/components/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Filters, Option } from '@/types';

/** Search, department and position inputs shared by the list pages. Place inside a FilterBar. */
export default function EmployeeFilters({
    filters,
    departments,
    types,
    placeholder = 'Employee name',
}: {
    filters: Filters;
    departments: string[];
    types?: Option[];
    placeholder?: string;
}) {
    return (
        <>
            <Field
                label="Search"
                className="w-full sm:w-auto sm:min-w-56 sm:flex-1"
            >
                <span className="relative">
                    <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        name="search"
                        type="search"
                        className="pl-9 font-normal"
                        placeholder={placeholder}
                        defaultValue={filters.search ?? ''}
                    />
                </span>
            </Field>
            <Field
                label="Department"
                className="w-[calc(50%-0.375rem)] sm:w-44"
            >
                <NativeSelect
                    name="department"
                    defaultValue={filters.department ?? ''}
                >
                    <option value="">All departments</option>
                    {departments.map((department) => (
                        <option key={department} value={department}>
                            {department}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            {types && (
                <Field
                    label="Position"
                    className="w-[calc(50%-0.375rem)] sm:w-44"
                >
                    <NativeSelect name="type" defaultValue={filters.type ?? ''}>
                        <option value="">All positions</option>
                        {types.map((type) => (
                            <option key={type.value} value={type.value}>
                                {type.label}
                            </option>
                        ))}
                    </NativeSelect>
                </Field>
            )}
        </>
    );
}
