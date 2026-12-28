import type { LucideIcon } from 'lucide-react';
import type { Tone } from '@/components/status-badge';
import { toneClasses } from '@/components/status-badge';
import { cn } from '@/lib/utils';

export default function StatCard({
    icon: Icon,
    label,
    value,
    hint,
    tone = 'neutral',
}: {
    icon: LucideIcon;
    label: string;
    value: string | number;
    hint?: string;
    tone?: Tone;
}) {
    return (
        <div className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs sm:p-5">
            <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {value}
                </p>
                {hint && (
                    <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
                )}
            </div>
            <span
                className={cn(
                    'hidden rounded-lg p-2.5 sm:block',
                    toneClasses[tone],
                )}
            >
                <Icon className="size-5" aria-hidden />
            </span>
        </div>
    );
}
