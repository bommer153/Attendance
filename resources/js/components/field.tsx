import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { cn } from '@/lib/utils';

export default function Field({
    label,
    error,
    className,
    children,
}: {
    label: string;
    error?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid content-start gap-1.5', className)}>
            <label className="grid gap-1.5 text-sm font-medium">
                {label}
                {children}
            </label>
            <InputError message={error} />
        </div>
    );
}
