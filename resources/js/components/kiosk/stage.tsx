import { CalendarClock, MapPin, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import DateBlock from '@/components/kiosk/date-block';
import { formatEventTime } from '@/lib/format';
import { postStyles } from '@/lib/post-styles';
import { cn } from '@/lib/utils';
import type { Post } from '@/types';

/** The rotating posters beside the scanner. */
export default function Stage({
    posts,
    onOpen,
}: {
    posts: Post[];
    onOpen: (post: Post) => void;
}) {
    const [currentId, setCurrentId] = useState<number>();
    const [paused, setPaused] = useState(false);

    // Whoever paused may have walked away, so the slides start again after a minute.
    useEffect(() => {
        if (!paused) {
            return;
        }

        const timer = setTimeout(() => setPaused(false), 60_000);

        return () => clearTimeout(timer);
    }, [paused]);

    if (posts.length === 0) {
        return (
            <div className="relative flex h-full flex-col justify-end overflow-hidden bg-seal-blue p-8 lg:p-14">
                <Watermark />
                <h2 className="relative max-w-3xl font-display text-5xl leading-[1.05] font-extrabold tracking-tight xl:text-7xl">
                    Welcome to Taguig City University
                </h2>
                <p className="relative mt-5 text-xl text-white/85">
                    Scan your ID when you arrive and before you leave.
                </p>
            </div>
        );
    }

    // Posts are refreshed while this runs, so the current one can disappear.
    const index = Math.max(
        posts.findIndex((post) => post.id === currentId),
        0,
    );
    const post = posts[index];
    const { label, icon: Icon, field } = postStyles[post.type];
    const onPicture = post.image_url !== null;

    return (
        <div className="flex h-full flex-col">
            <article
                key={post.id}
                className={cn(
                    'relative flex min-h-[26rem] flex-1 flex-col justify-between gap-8 overflow-hidden p-8 duration-700 motion-safe:animate-in motion-safe:fade-in lg:p-12 xl:p-14',
                    onPicture ? 'bg-navy text-white' : field,
                )}
            >
                {post.image_url ? (
                    <>
                        <img
                            src={post.image_url}
                            alt=""
                            className="absolute inset-0 size-full object-cover"
                        />
                        <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/75 to-navy/20" />
                    </>
                ) : (
                    <Watermark />
                )}

                <div className="relative flex items-center justify-between gap-4">
                    <p
                        className={cn(
                            'flex items-center gap-2.5 text-lg font-semibold',
                            onPicture && ['rounded-md px-3.5 py-1.5', field],
                        )}
                    >
                        <Icon className="size-6" aria-hidden /> {label}
                    </p>
                    {posts.length > 1 && (
                        <button
                            type="button"
                            aria-label={paused ? 'Play slides' : 'Pause slides'}
                            onClick={() => setPaused(!paused)}
                            className="grid size-11 place-items-center rounded-full border-2 border-current hover:bg-current/15 focus-visible:outline-4 focus-visible:outline-current/50"
                        >
                            {paused ? (
                                <Play className="size-5" />
                            ) : (
                                <Pause className="size-5" />
                            )}
                        </button>
                    )}
                </div>

                <div className="relative max-w-4xl">
                    {post.starts_at && (
                        <div className="mb-7 hidden tall:block">
                            <DateBlock date={post.starts_at} large />
                        </div>
                    )}
                    <h2 className="line-clamp-4 font-display text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl xl:text-7xl 2xl:text-8xl">
                        {post.title}
                    </h2>
                    {post.starts_at && (
                        <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-lg font-semibold xl:text-xl">
                            <p className="flex items-center gap-2.5">
                                <CalendarClock
                                    className="size-6 shrink-0"
                                    aria-hidden
                                />
                                {formatEventTime(post.starts_at, post.ends_at)}
                            </p>
                            {post.location && (
                                <p className="flex items-center gap-2.5">
                                    <MapPin
                                        className="size-6 shrink-0"
                                        aria-hidden
                                    />
                                    {post.location}
                                </p>
                            )}
                        </div>
                    )}
                    <p className="mt-5 line-clamp-3 max-w-2xl text-lg leading-relaxed xl:text-xl">
                        {post.body}
                    </p>
                    <button
                        type="button"
                        onClick={() => onOpen(post)}
                        className="mt-7 rounded-md border-2 border-current px-5 py-2.5 font-semibold hover:bg-current/15 focus-visible:outline-4 focus-visible:outline-current/50"
                    >
                        Read more
                    </button>
                </div>
                {posts.length > 1 && (
                    // This bar is also the timer: the next slide starts when it is full.
                    <span
                        className="absolute inset-x-0 bottom-0 h-1.5 origin-left animate-slide-timer bg-current"
                        style={{
                            animationPlayState: paused ? 'paused' : 'running',
                        }}
                        onAnimationEnd={() =>
                            setCurrentId(posts[(index + 1) % posts.length].id)
                        }
                    />
                )}
            </article>

            {posts.length > 1 && (
                <nav
                    aria-label="Slides"
                    className="hidden auto-cols-fr grid-flow-col divide-x-2 divide-gold border-t-4 border-gold bg-navy md:grid"
                >
                    {posts.map((item, i) => (
                        <button
                            key={item.id}
                            type="button"
                            aria-current={i === index}
                            onClick={() => setCurrentId(item.id)}
                            className={cn(
                                'flex flex-col items-start px-4 py-4 text-left hover:bg-white/10 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-gold xl:px-5',
                                i === index && 'bg-seal-blue',
                            )}
                        >
                            <span className="block text-sm text-white/75">
                                {postStyles[item.type].label}
                            </span>
                            <span className="mt-0.5 line-clamp-2 font-semibold">
                                {item.title}
                            </span>
                        </button>
                    ))}
                </nav>
            )}
        </div>
    );
}

function Watermark() {
    return (
        <img
            src="/tculogo.png"
            alt=""
            className="absolute -right-28 -bottom-40 size-[44rem] max-w-none opacity-15"
        />
    );
}
