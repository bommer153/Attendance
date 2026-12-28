import { CircleCheck, CircleX, Info } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { formatMinutes } from '@/lib/format';
import { cn } from '@/lib/utils';

export type ScanResult = {
    status:
        | 'not_found'
        | 'time_in'
        | 'too_soon'
        | 'time_out'
        | 'already_out'
        | 'error';
    message?: string;
    employee?: { name: string; position: string; department: string } | null;
    time_in?: string | null;
    time_out?: string | null;
    worked?: number | null;
};

const messages: Record<
    ScanResult['status'],
    { text: string; tone: string; icon: LucideIcon }
> = {
    time_in: {
        text: 'Time in recorded',
        tone: 'bg-seal-green',
        icon: CircleCheck,
    },
    time_out: {
        text: 'Time out recorded',
        tone: 'bg-seal-green',
        icon: CircleCheck,
    },
    too_soon: { text: 'Already timed in', tone: 'bg-amber-700', icon: Info },
    already_out: {
        text: 'Already timed out today',
        tone: 'bg-amber-700',
        icon: Info,
    },
    not_found: {
        text: 'QR code not found',
        tone: 'bg-seal-red',
        icon: CircleX,
    },
    error: { text: 'Not recorded', tone: 'bg-seal-red', icon: CircleX },
};

/** Fills the whole stage, so it can be read from a few steps away. */
export default function ScanResultPanel({ result }: { result: ScanResult }) {
    const { text, tone, icon: Icon } = messages[result.status];

    return (
        <div
            className={cn(
                'flex h-full min-h-[26rem] flex-col justify-center gap-8 p-8 duration-200 motion-safe:animate-in motion-safe:fade-in lg:p-14',
                tone,
            )}
        >
            <p className="flex items-center gap-4 text-3xl font-semibold xl:text-4xl">
                <Icon className="size-14 shrink-0 xl:size-16" aria-hidden />
                {text}
            </p>
            {result.message && (
                <p className="max-w-3xl text-3xl">{result.message}</p>
            )}
            {result.status === 'not_found' && (
                <p className="max-w-3xl text-3xl">
                    This ID is not registered. Please go to MIS.
                </p>
            )}
            {result.employee && (
                <>
                    <div>
                        <p className="font-display text-5xl leading-[1.05] font-extrabold tracking-tight text-balance xl:text-8xl">
                            {result.employee.name}
                        </p>
                        <p className="mt-3 text-xl xl:text-2xl">
                            {result.employee.position},{' '}
                            {result.employee.department}
                        </p>
                    </div>
                    <dl className="grid max-w-4xl divide-y-2 divide-white/40 border-y-2 border-white/40 sm:grid-cols-3 sm:divide-x-2 sm:divide-y-0">
                        {[
                            ['Time in', result.time_in],
                            ['Time out', result.time_out],
                            [
                                'Total',
                                result.time_out
                                    ? formatMinutes(result.worked ?? 0)
                                    : null,
                            ],
                        ].map(([name, value]) => (
                            <div
                                key={name}
                                className="py-4 sm:px-6 sm:first:pl-0"
                            >
                                <dt className="text-lg">{name}</dt>
                                <dd className="mt-1 text-3xl font-semibold whitespace-nowrap tabular-nums xl:text-4xl">
                                    {value ?? '-'}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </>
            )}
        </div>
    );
}
