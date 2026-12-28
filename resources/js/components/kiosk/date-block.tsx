import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

/** A calendar page: month on red, day below. */
export default function DateBlock({
    date,
    large = false,
}: {
    date: string;
    large?: boolean;
}) {
    const [month, day] = formatDate(date).replace(',', '').split(' ');

    return (
        <p
            className={cn(
                'h-fit shrink-0 overflow-hidden rounded-md border-2 border-seal-red bg-white text-center text-navy',
                large ? 'w-36' : 'w-18',
            )}
        >
            <span
                className={cn(
                    'block bg-seal-red font-semibold text-white',
                    large ? 'py-1.5 text-xl' : 'py-0.5 text-sm',
                )}
            >
                {month}
            </span>
            <span
                className={cn(
                    'block font-display font-extrabold tabular-nums',
                    large ? 'py-1 text-7xl' : 'py-1 text-3xl',
                )}
            >
                {day}
            </span>
        </p>
    );
}
