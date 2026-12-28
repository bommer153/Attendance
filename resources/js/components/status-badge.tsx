import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type Tone = 'good' | 'warning' | 'bad' | 'info' | 'neutral';

export const toneClasses: Record<Tone, string> = {
    good: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300',
    warning:
        'bg-amber-50 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
    bad: 'bg-red-50 text-red-700 dark:bg-red-400/15 dark:text-red-300',
    info: 'bg-primary/10 text-primary',
    neutral: 'bg-muted text-muted-foreground',
};

/** Always an icon or text besides the colour, so status never depends on colour alone. */
export default function StatusBadge({
    tone = 'neutral',
    icon: Icon,
    children,
}: {
    tone?: Tone;
    icon?: LucideIcon;
    children: ReactNode;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                toneClasses[tone],
            )}
        >
            {Icon && <Icon className="size-3.5" aria-hidden />}
            {children}
        </span>
    );
}
