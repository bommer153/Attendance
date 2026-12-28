import type { ReactNode } from 'react';

/** Red band and gold rule from the TCU seal, shared by the kiosk and login pages. */
export default function SealHeader({ children }: { children?: ReactNode }) {
    return (
        <header className="relative z-30 flex h-20 items-center justify-between gap-4 border-b-4 border-gold bg-seal-red px-6 text-white lg:px-10">
            <div className="flex items-center gap-4">
                <img
                    src="/tculogo.png"
                    alt=""
                    className="size-16 rounded-full border-2 border-gold bg-white p-0.5 sm:size-24 sm:translate-y-3"
                />
                <div className="leading-tight">
                    <p className="font-display text-base leading-tight font-extrabold tracking-wide sm:text-2xl">
                        TAGUIG CITY UNIVERSITY
                    </p>
                    <p className="hidden text-sm sm:block">
                        Attendance Monitoring System
                    </p>
                </div>
            </div>
            {children}
        </header>
    );
}
