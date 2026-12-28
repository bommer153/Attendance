/** "2026-12-28T08:05" -> "8:05 AM". Read as written, so the viewer's timezone never shifts it. */
export function formatTime(value: string | null): string {
    if (!value) {
        return '-';
    }

    const [hour, minute] = value.slice(11, 16).split(':');
    const h = Number(hour);

    return `${h % 12 || 12}:${minute} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "2026-12-28" -> "Dec 28, 2026" */
export function formatDate(date: string): string {
    return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString(
        'en-PH',
        {
            timeZone: 'UTC',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        },
    );
}

/** Move a date ("2026-12-28") by days, or a month ("2026-12") by months. */
export function shiftDate(value: string, by: number): string {
    const [year, month, day] = value.split('-').map(Number);

    return day === undefined
        ? new Date(Date.UTC(year, month - 1 + by, 1)).toISOString().slice(0, 7)
        : new Date(Date.UTC(year, month - 1, day + by))
              .toISOString()
              .slice(0, 10);
}

/** 485 -> "8h 05m" */
export function formatMinutes(total: number | null): string {
    if (total === null) {
        return '-';
    }

    return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, '0')}m`;
}

export type Times = { time_in: string; time_out: string | null } | null;

/** Before and after times in the activity log */
export function describeTimes(times: Times): string {
    return times
        ? `${formatTime(times.time_in)} to ${times.time_out ? formatTime(times.time_out) : 'no time out'}`
        : 'No record';
}

/** "Jan 5, 2027, 9:00 AM to 12:00 PM", or with both dates when it runs over several days */
export function formatEventTime(start: string, end: string | null): string {
    const from = `${formatDate(start)}, ${formatTime(start)}`;

    if (!end) {
        return from;
    }

    return start.slice(0, 10) === end.slice(0, 10)
        ? `${from} to ${formatTime(end)}`
        : `${from} to ${formatDate(end)}, ${formatTime(end)}`;
}
