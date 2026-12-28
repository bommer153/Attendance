import { Link } from '@inertiajs/react';
import SealHeader from '@/components/seal-header';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh flex-col">
            <SealHeader>
                <Link
                    href={home()}
                    className="rounded-md border-2 border-white px-4 py-2 font-semibold whitespace-nowrap hover:bg-white hover:text-seal-red focus-visible:outline-4 focus-visible:outline-gold"
                >
                    Open kiosk
                </Link>
            </SealHeader>

            <div className="grid flex-1 lg:grid-cols-[3fr_2fr]">
                <aside className="relative hidden flex-col justify-end overflow-hidden border-r-4 border-gold bg-seal-blue p-14 text-white lg:flex">
                    <img
                        src="/tculogo.png"
                        alt=""
                        className="absolute -top-24 -right-32 size-[44rem] max-w-none opacity-15"
                    />
                    <h2 className="relative max-w-2xl font-display text-6xl leading-[1.05] font-extrabold tracking-tight text-balance">
                        Every hour of service, on record.
                    </h2>
                    <p className="relative mt-5 max-w-lg text-xl text-white/90">
                        Daily time records and schedules for teaching and
                        non-teaching personnel.
                    </p>
                </aside>

                <main className="flex flex-col items-center justify-center bg-card p-6">
                    <div className="w-full max-w-sm space-y-8">
                        <div>
                            <h1 className="font-display text-3xl font-extrabold tracking-tight">
                                {title}
                            </h1>
                            <p className="mt-1 text-muted-foreground">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
