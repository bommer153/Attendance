import { Head } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { index } from '@/actions/App/Http/Controllers/LogController';
import EmptyState from '@/components/empty-state';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import { Table, Td, Th } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { describeTimes, formatDate } from '@/lib/format';
import type { Times } from '@/lib/format';
import type { ActivityRow, Paginated } from '@/types';

type Props = {
    activity: Paginated<ActivityRow>;
    denied: Paginated<{
        id: number;
        ip_address: string;
        url: string;
        user_agent: string | null;
        created_at: string;
    }>;
};

const label = (key: string) =>
    key.charAt(0).toUpperCase() + key.slice(1).replaceAll('_', ' ');

function text(value: unknown): string {
    if (Array.isArray(value)) {
        return `${value.length} time blocks`;
    }

    if (typeof value === 'boolean') {
        return value ? 'Yes' : 'No';
    }

    return typeof value === 'string' || typeof value === 'number'
        ? String(value)
        : 'none';
}

function Details({ details }: { details: ActivityRow['details'] }) {
    if (!details) {
        return null;
    }

    const after = details.after as Record<string, unknown> | undefined;

    if (after && 'time_in' in after) {
        return (
            <>
                {formatDate(String(details.date))}:{' '}
                {describeTimes(details.before as Times)} changed to{' '}
                {describeTimes(after as Times)}
                <br />
                <span className="text-muted-foreground">
                    Reason: {String(details.reason)}
                </span>
            </>
        );
    }

    if (after) {
        const before = details.before as Record<string, unknown>;

        return Object.keys(after).map((key) => (
            <div key={key}>
                {label(key)}: {text(before[key])} changed to {text(after[key])}
            </div>
        ));
    }

    return Object.entries(details).map(([key, value]) => (
        <div key={key}>
            {label(key)}: {text(value)}
        </div>
    ));
}

export default function Logs({ activity, denied }: Props) {
    const [tab, setTab] = useState('activity');

    return (
        <>
            <Head title="Logs" />

            <PageHeader
                title="Logs"
                description="Every change made by staff, and devices that were refused access."
            >
                <ToggleGroup
                    type="single"
                    variant="outline"
                    aria-label="Log"
                    className="bg-card"
                    value={tab}
                    onValueChange={(value) => value && setTab(value)}
                >
                    <ToggleGroupItem value="activity" className="px-4">
                        Activity
                    </ToggleGroupItem>
                    <ToggleGroupItem value="denied" className="px-4">
                        Blocked devices ({denied.total})
                    </ToggleGroupItem>
                </ToggleGroup>
            </PageHeader>

            {tab === 'activity' ? (
                <>
                    <Table>
                        <thead>
                            <tr>
                                <Th>Date</Th>
                                <Th>User</Th>
                                <Th>Action</Th>
                                <Th>Employee</Th>
                                <Th>Details</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {activity.data.map((log) => (
                                <tr key={log.id}>
                                    <Td className="whitespace-nowrap text-muted-foreground">
                                        {log.created_at}
                                    </Td>
                                    <Td className="whitespace-nowrap">
                                        {log.user ?? 'System'}
                                    </Td>
                                    <Td className="font-medium whitespace-nowrap">
                                        {log.action}
                                    </Td>
                                    <Td className="whitespace-nowrap">
                                        {log.employee}
                                    </Td>
                                    <Td>
                                        <Details details={log.details} />
                                    </Td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                    <Pagination page={activity} />
                </>
            ) : (
                <>
                    <Table>
                        <thead>
                            <tr>
                                <Th>Date</Th>
                                <Th>IP address</Th>
                                <Th>Page</Th>
                                <Th>Browser</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {denied.data.map((log) => (
                                <tr key={log.id}>
                                    <Td className="whitespace-nowrap text-muted-foreground">
                                        {log.created_at}
                                    </Td>
                                    <Td className="font-mono">
                                        {log.ip_address}
                                    </Td>
                                    <Td className="break-all">{log.url}</Td>
                                    <Td className="text-muted-foreground">
                                        {log.user_agent}
                                    </Td>
                                </tr>
                            ))}
                            {denied.data.length === 0 && (
                                <tr>
                                    <Td colSpan={4}>
                                        <EmptyState
                                            icon={ShieldCheck}
                                            title="No blocked devices"
                                            description="Devices that are not on the allowed list will appear here."
                                        />
                                    </Td>
                                </tr>
                            )}
                        </tbody>
                    </Table>
                    <Pagination page={denied} />
                </>
            )}
        </>
    );
}

Logs.layout = {
    breadcrumbs: [{ title: 'Logs', href: index() }],
};
