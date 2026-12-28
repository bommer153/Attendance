import type { LucideIcon } from 'lucide-react';

export default function EmptyState({
    icon: Icon,
    title,
    description,
}: {
    icon: LucideIcon;
    title: string;
    description?: string;
}) {
    return (
        <div className="grid justify-items-center gap-1 px-4 py-14 text-center">
            <span className="mb-2 rounded-full bg-muted p-3 text-muted-foreground">
                <Icon className="size-6" aria-hidden />
            </span>
            <p className="font-medium">{title}</p>
            {description && (
                <p className="max-w-sm text-sm text-muted-foreground">
                    {description}
                </p>
            )}
        </div>
    );
}
