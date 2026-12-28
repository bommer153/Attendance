import { Form, Link } from '@inertiajs/react';
import type { FormComponentRef } from '@inertiajs/core';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** Filters that apply by themselves: right away on Enter, or shortly after the last change. */
export default function FilterBar({
    action,
    active,
    children,
}: {
    action: string;
    active: boolean;
    children: ReactNode | ((errors: Record<string, string>) => ReactNode);
}) {
    const form = useRef<FormComponentRef>(null);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => () => clearTimeout(timer.current), []);

    return (
        <Form
            ref={form}
            action={action}
            method="get"
            options={{
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }}
            onBefore={() => clearTimeout(timer.current)}
            onChange={() => {
                clearTimeout(timer.current);
                timer.current = setTimeout(() => form.current?.submit(), 400);
            }}
            className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-xs print:hidden"
        >
            {({ errors }) => (
                <>
                    {typeof children === 'function'
                        ? children(errors)
                        : children}
                    {active && (
                        <Button asChild variant="ghost">
                            <Link href={action}>
                                <X /> Clear
                            </Link>
                        </Button>
                    )}
                    <button type="submit" className="sr-only" tabIndex={-1}>
                        Apply filters
                    </button>
                </>
            )}
        </Form>
    );
}
