import { CalendarDays, Megaphone, Newspaper } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PostType } from '@/types';

/** One seal colour per kind of post, always next to its icon and name. */
export const postStyles: Record<
    PostType,
    { label: string; icon: LucideIcon; field: string }
> = {
    announcement: {
        label: 'Announcement',
        icon: Megaphone,
        field: 'bg-seal-red text-white',
    },
    news: { label: 'News', icon: Newspaper, field: 'bg-seal-blue text-white' },
    event: { label: 'Event', icon: CalendarDays, field: 'bg-gold text-navy' },
};
