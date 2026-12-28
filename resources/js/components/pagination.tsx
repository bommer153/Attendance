import { router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Paginated } from '@/types';

export default function Pagination({ page }: { page: Paginated<unknown> }) {
    if (page.total === 0) {
        return null;
    }

    const go = (url: string | null) =>
        url && router.get(url, {}, { preserveState: true });

    return (
        <nav
            aria-label="Pages"
            className="flex items-center justify-between text-sm text-muted-foreground print:hidden"
        >
            <span>
                Showing {page.from} to {page.to} of {page.total}
            </span>
            {page.last_page > 1 && (
                <span className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!page.prev_page_url}
                        onClick={() => go(page.prev_page_url)}
                    >
                        <ChevronLeft /> Previous
                    </Button>
                    Page {page.current_page} of {page.last_page}
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!page.next_page_url}
                        onClick={() => go(page.next_page_url)}
                    >
                        Next <ChevronRight />
                    </Button>
                </span>
            )}
        </nav>
    );
}
