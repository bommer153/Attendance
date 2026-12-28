import {
    CircleAlert,
    CircleCheck,
    ClockAlert,
    LogOut,
    Timer,
} from 'lucide-react';
import StatusBadge from '@/components/status-badge';
import { formatMinutes } from '@/lib/format';
import type { AttendanceRow } from '@/types';

export default function AttendanceStatus({
    attendance,
    isToday,
}: {
    attendance: AttendanceRow;
    isToday: boolean;
}) {
    const { late, undertime, time_out } = attendance;

    return (
        <span className="flex flex-wrap gap-1">
            {!!late && (
                <StatusBadge tone="warning" icon={ClockAlert}>
                    Late {formatMinutes(late)}
                </StatusBadge>
            )}
            {!!undertime && (
                <StatusBadge tone="warning" icon={LogOut}>
                    Undertime {formatMinutes(undertime)}
                </StatusBadge>
            )}
            {!time_out &&
                (isToday ? (
                    <StatusBadge tone="info" icon={Timer}>
                        Still in
                    </StatusBadge>
                ) : (
                    <StatusBadge tone="bad" icon={CircleAlert}>
                        No time out
                    </StatusBadge>
                ))}
            {time_out && late === 0 && undertime === 0 && (
                <StatusBadge tone="good" icon={CircleCheck}>
                    Complete
                </StatusBadge>
            )}
            {time_out && late === null && (
                <StatusBadge>No schedule</StatusBadge>
            )}
        </span>
    );
}
