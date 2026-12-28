import { Clock, MapPin, Pin } from 'lucide-react';
import type { ReactNode } from 'react';
import DateBlock from '@/components/kiosk/date-block';
import { formatDate, formatEventTime } from '@/lib/format';
import type { Post } from '@/types';

type Props = { posts: Post[]; onOpen: (post: Post) => void };

/** Everything that is up right now, below the scanner. A kind without posts is left out. */
export default function PostSections({ posts, onOpen }: Props) {
    const of = (type: Post['type']) =>
        posts.filter((post) => post.type === type);
    const news = of('news');
    const announcements = of('announcement');
    const events = of('event').sort((a, b) =>
        (a.starts_at ?? '').localeCompare(b.starts_at ?? ''),
    );

    return (
        <div className="bg-white text-navy">
            <div className="mx-auto grid max-w-7xl gap-x-16 gap-y-20 px-6 py-16 empty:hidden lg:grid-cols-2 lg:px-10 lg:py-24">
                {announcements.length > 0 && (
                    <Section id="announcement" title="Announcements">
                        <ul className="divide-y divide-navy/15 border-y border-navy/15">
                            {announcements.map((post) => (
                                <li key={post.id} className="relative py-6">
                                    <Title post={post} onOpen={onOpen} />
                                    <p className="mt-2 line-clamp-2 text-navy/80">
                                        {post.body}
                                    </p>
                                    <p className="mt-3 flex items-center gap-4 text-sm text-navy/70">
                                        {formatDate(post.published_at)}
                                        {post.is_pinned && (
                                            <span className="flex items-center gap-1 font-semibold text-seal-red">
                                                <Pin
                                                    className="size-4"
                                                    aria-hidden
                                                />
                                                Important
                                            </span>
                                        )}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}

                {events.length > 0 && (
                    <Section id="event" title="Upcoming events">
                        <ul className="divide-y divide-navy/15 border-y border-navy/15">
                            {events.map((post) => (
                                <li
                                    key={post.id}
                                    className="relative flex gap-6 py-6"
                                >
                                    <DateBlock date={post.starts_at ?? ''} />
                                    <div className="min-w-0">
                                        <Title post={post} onOpen={onOpen} />
                                        <p className="mt-2 flex items-center gap-2 text-navy/80">
                                            <Clock
                                                className="size-4 shrink-0"
                                                aria-hidden
                                            />
                                            {formatEventTime(
                                                post.starts_at ?? '',
                                                post.ends_at,
                                            )}
                                        </p>
                                        {post.location && (
                                            <p className="mt-1 flex items-center gap-2 text-navy/80">
                                                <MapPin
                                                    className="size-4 shrink-0"
                                                    aria-hidden
                                                />
                                                {post.location}
                                            </p>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}

                {news.length > 0 && (
                    <Section id="news" title="News" className="lg:col-span-2">
                        <ul className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                            {news.map((post) => (
                                <li
                                    key={post.id}
                                    className="relative border-t-4 border-seal-blue pt-5"
                                >
                                    {post.image_url && (
                                        <img
                                            src={post.image_url}
                                            alt=""
                                            loading="lazy"
                                            className="mb-5 aspect-video w-full object-cover"
                                        />
                                    )}
                                    <Title post={post} onOpen={onOpen} />
                                    <p className="mt-2 line-clamp-3 text-navy/80">
                                        {post.body}
                                    </p>
                                    <p className="mt-3 text-sm text-navy/70">
                                        {formatDate(post.published_at)}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}
            </div>
        </div>
    );
}

function Section({
    id,
    title,
    className,
    children,
}: {
    id: string;
    title: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section id={id} className={`scroll-mt-32 ${className ?? ''}`}>
            <h2 className="mb-8 font-display text-4xl font-extrabold tracking-tight lg:text-5xl">
                {title}
            </h2>
            {children}
        </section>
    );
}

/** The button covers its whole list item, which must be `relative`. */
function Title({ post, onOpen }: { post: Post; onOpen: Props['onOpen'] }) {
    return (
        <h3 className="text-xl font-semibold text-balance">
            <button
                type="button"
                onClick={() => onOpen(post)}
                className="text-left after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:outline-4 focus-visible:after:outline-gold"
            >
                {post.title}
            </button>
        </h3>
    );
}
