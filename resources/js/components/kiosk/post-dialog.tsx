import { X } from 'lucide-react';
import type { RefObject } from 'react';
import { formatDate, formatEventTime } from '@/lib/format';
import { postStyles } from '@/lib/post-styles';
import { cn } from '@/lib/utils';
import type { Post } from '@/types';

/**
 * Full text of a post. A native dialog, because the kiosk must be able to close it
 * and move the keyboard to the scan box in the middle of a key press.
 */
export default function PostDialog({
    ref,
    post,
}: {
    ref: RefObject<HTMLDialogElement | null>;
    post: Post | null;
}) {
    const style = post && postStyles[post.type];

    return (
        <dialog
            ref={ref}
            aria-labelledby="post-title"
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    event.currentTarget.close();
                }
            }}
            className="m-auto max-h-[85svh] w-[min(48rem,calc(100vw-2rem))] overflow-y-auto rounded-xl bg-white text-navy shadow-2xl backdrop:bg-navy/80"
        >
            {post && style && (
                <article>
                    <div
                        className={cn(
                            'sticky top-0 z-10 flex items-center justify-between border-b-4 border-gold px-8 py-4',
                            style.field,
                        )}
                    >
                        <p className="flex items-center gap-2.5 text-lg font-semibold">
                            <style.icon className="size-6" aria-hidden />
                            {style.label}
                        </p>
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={() => ref.current?.close()}
                            className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-current/15 focus-visible:outline-4 focus-visible:outline-current/50"
                        >
                            <X className="size-6" />
                        </button>
                    </div>
                    {post.image_url && (
                        <img
                            src={post.image_url}
                            alt=""
                            className="max-h-96 w-full object-cover"
                        />
                    )}
                    <div className="p-8">
                        <h2
                            id="post-title"
                            className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl"
                        >
                            {post.title}
                        </h2>
                        <p className="mt-3 font-semibold text-navy/80">
                            {post.starts_at
                                ? [
                                      formatEventTime(
                                          post.starts_at,
                                          post.ends_at,
                                      ),
                                      post.location,
                                  ]
                                      .filter(Boolean)
                                      .join(', ')
                                : formatDate(post.published_at)}
                        </p>
                        <p className="mt-6 max-w-prose text-lg leading-relaxed whitespace-pre-line">
                            {post.body}
                        </p>
                    </div>
                </article>
            )}
        </dialog>
    );
}
