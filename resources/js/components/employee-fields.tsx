import Field from '@/components/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Option } from '@/types';

export type EmployeeValues = {
    first_name: string;
    middle_name: string | null;
    last_name: string;
    department: string;
    employment_type: string;
};

export default function EmployeeFields({
    values,
    types,
    errors,
}: {
    values?: EmployeeValues;
    types: Option[];
    errors: Record<string, string>;
}) {
    return (
        <>
            <Field label="First name" error={errors.first_name}>
                <Input
                    name="first_name"
                    required
                    defaultValue={values?.first_name}
                />
            </Field>
            <Field label="Middle name" error={errors.middle_name}>
                <Input
                    name="middle_name"
                    defaultValue={values?.middle_name ?? ''}
                />
            </Field>
            <Field label="Last name" error={errors.last_name}>
                <Input
                    name="last_name"
                    required
                    defaultValue={values?.last_name}
                />
            </Field>
            <Field label="Department" error={errors.department}>
                <Input
                    name="department"
                    required
                    defaultValue={values?.department}
                />
            </Field>
            <Field label="Position" error={errors.employment_type}>
                <NativeSelect
                    name="employment_type"
                    defaultValue={values?.employment_type}
                >
                    {types.map((type) => (
                        <option key={type.value} value={type.value}>
                            {type.label}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
        </>
    );
}
