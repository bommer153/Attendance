export default function AppLogo() {
    return (
        <>
            <img
                src="/tculogo.png"
                alt=""
                className="size-10 rounded-full bg-white p-0.5 group-data-[collapsible=icon]:size-8"
            />
            <span className="ml-1 grid flex-1 text-left leading-tight">
                <span className="truncate font-display font-extrabold text-white">
                    TCU Attendance
                </span>
                <span className="truncate text-xs text-white/90">
                    Taguig City University
                </span>
            </span>
        </>
    );
}
