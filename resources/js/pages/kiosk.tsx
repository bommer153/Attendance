import { Head, Link } from '@inertiajs/react';
import { CameraOff, ScanLine } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import PostDialog from '@/components/kiosk/post-dialog';
import PostSections from '@/components/kiosk/post-sections';
import ScanResultPanel from '@/components/kiosk/scan-result';
import type { ScanResult } from '@/components/kiosk/scan-result';
import Stage from '@/components/kiosk/stage';
import SealHeader from '@/components/seal-header';
import { cn } from '@/lib/utils';
import { login, scan } from '@/routes';
import { posts as postsApi } from '@/routes/api';
import type { Post } from '@/types';

const RESULT_MS = 10_000;
const REFRESH_MS = 60_000;
const IDLE_MS = 60_000;

const sections = [
    ['announcement', 'Announcements'],
    ['event', 'Events'],
    ['news', 'News'],
] as const;

async function takePhoto(video: HTMLVideoElement | null): Promise<Blob> {
    const track = (video?.srcObject as MediaStream | null)?.getVideoTracks()[0];

    if (!video?.videoWidth || track?.readyState !== 'live') {
        throw new Error('The camera is not working. Please call MIS.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = Math.round((480 * video.videoHeight) / video.videoWidth);
    canvas
        .getContext('2d')
        ?.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) =>
                blob
                    ? resolve(blob)
                    : reject(new Error('The photo could not be taken.')),
            'image/jpeg',
            0.85,
        );
    });
}

async function sendScan(qrCode: string, photo: Blob): Promise<ScanResult> {
    const body = new FormData();
    body.append('qr_code', qrCode);
    body.append('photo', photo, 'snap.jpg');

    const response = await fetch(scan.url(), {
        method: 'POST',
        body,
        headers: { Accept: 'application/json' },
    }).catch(() => {
        throw new Error('Cannot reach the server. Please scan again.');
    });

    if (!response.ok) {
        throw new Error(
            response.status === 429
                ? 'Too many scans. Wait a minute and scan again.'
                : `Server error ${response.status}. Please scan again.`,
        );
    }

    return (await response.json()) as ScanResult;
}

export default function Kiosk({ posts: initialPosts }: { posts: Post[] }) {
    const video = useRef<HTMLVideoElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const [cameraError, setCameraError] = useState(false);
    const [now, setNow] = useState(() => new Date());
    const [result, setResult] = useState<ScanResult | null>(null);
    const [posts, setPosts] = useState(initialPosts);
    const [openPost, setOpenPost] = useState<Post | null>(null);

    useEffect(() => {
        let stream: MediaStream | undefined;
        let cancelled = false;

        async function start() {
            try {
                // mediaDevices is undefined on plain http, except on localhost.
                stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                });

                if (cancelled) {
                    stream.getTracks().forEach((track) => track.stop());

                    return;
                }

                stream.getVideoTracks()[0].onended = () => setCameraError(true);

                if (video.current) {
                    video.current.srcObject = stream;
                }
            } catch {
                if (!cancelled) {
                    setCameraError(true);
                }
            }
        }

        void start();

        return () => {
            cancelled = true;
            stream?.getTracks().forEach((track) => track.stop());
        };
    }, []);

    // The scanner types like a keyboard, so typing anywhere on the page must land in the scan box.
    useEffect(() => {
        let lastUsed = Date.now();
        const touch = () => (lastUsed = Date.now());

        function catchScan(event: KeyboardEvent) {
            touch();

            if (
                event.key.length === 1 &&
                event.key !== ' ' &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.altKey
            ) {
                dialog.current?.close();
                input.current?.focus({ preventScroll: true });
            }
        }

        const timer = setInterval(() => {
            setNow(new Date());

            if (document.activeElement === document.body) {
                input.current?.focus({ preventScroll: true });
            }

            // Someone read a post and walked away: go back to the scanner.
            if (Date.now() - lastUsed > IDLE_MS) {
                touch();
                dialog.current?.close();
                window.scrollTo({ top: 0 });
            }
        }, 1000);

        window.addEventListener('keydown', catchScan);
        window.addEventListener('pointermove', touch);
        window.addEventListener('scroll', touch, { passive: true });

        return () => {
            clearInterval(timer);
            window.removeEventListener('keydown', catchScan);
            window.removeEventListener('pointermove', touch);
            window.removeEventListener('scroll', touch);
        };
    }, []);

    useEffect(() => {
        async function refresh() {
            try {
                const response = await fetch(postsApi.url(), {
                    headers: { Accept: 'application/json' },
                });

                if (response.ok) {
                    setPosts(
                        ((await response.json()) as { data: Post[] }).data,
                    );
                }
            } catch {
                // Offline: keep showing the posts we have and try again later.
            }
        }

        const timer = setInterval(() => void refresh(), REFRESH_MS);

        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!result) {
            return;
        }

        window.scrollTo({ top: 0 });
        const timer = setTimeout(() => setResult(null), RESULT_MS);

        return () => clearTimeout(timer);
    }, [result]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        const qrCode = input.current?.value.trim();

        if (!input.current || !qrCode) {
            return;
        }

        input.current.value = '';

        try {
            setResult(await sendScan(qrCode, await takePhoto(video.current)));
        } catch (error) {
            setResult({ status: 'error', message: (error as Error).message });
        }
    }

    function open(post: Post) {
        setOpenPost(post);
        dialog.current?.showModal();
    }

    const [time, period] = now.toLocaleTimeString('en-US').split(' ');

    return (
        <div className="bg-navy text-white">
            <Head title="Kiosk" />

            <div className="flex flex-col lg:min-h-svh">
                <SealHeader>
                    <nav className="flex items-center gap-1 font-semibold">
                        {sections
                            .filter(([type]) =>
                                posts.some((post) => post.type === type),
                            )
                            .map(([type, label]) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() =>
                                        document
                                            .getElementById(type)
                                            ?.scrollIntoView()
                                    }
                                    className="hidden rounded-md px-4 py-2.5 hover:bg-white/15 focus-visible:outline-4 focus-visible:outline-gold md:block"
                                >
                                    {label}
                                </button>
                            ))}
                        <Link
                            href={login()}
                            className="ml-2 rounded-md border-2 border-white px-4 py-2 whitespace-nowrap hover:bg-white hover:text-seal-red focus-visible:outline-4 focus-visible:outline-gold"
                        >
                            Staff login
                        </Link>
                    </nav>
                </SealHeader>

                <main className="flex flex-1 flex-col-reverse lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_28rem]">
                    <section
                        aria-label="Scan result and posts"
                        className={cn(result && 'max-lg:order-last')}
                    >
                        <div aria-live="assertive" className="contents">
                            {result && <ScanResultPanel result={result} />}
                        </div>
                        {/* Hidden, not removed, so the slides continue where they were. */}
                        <div className={cn('h-full', result && 'hidden')}>
                            <Stage posts={posts.slice(0, 5)} onOpen={open} />
                        </div>
                    </section>

                    <section
                        aria-label="Time in and time out"
                        className="flex flex-col justify-center gap-6 border-gold p-6 max-lg:border-b-4 max-lg:pt-10 lg:border-l-4 lg:p-8"
                    >
                        <div>
                            <p className="font-display text-6xl leading-none font-extrabold tracking-tight whitespace-nowrap tabular-nums xl:text-7xl">
                                {time}
                                <span className="ml-2 text-2xl tracking-normal">
                                    {period}
                                </span>
                            </p>
                            <p className="mt-3 text-lg text-white/85">
                                {now.toLocaleDateString('en-PH', {
                                    dateStyle: 'full',
                                })}
                            </p>
                        </div>
                        {cameraError ? (
                            <div
                                role="alert"
                                className="grid aspect-[4/3] w-full content-center justify-items-center gap-3 rounded-lg bg-seal-red p-6 text-center"
                            >
                                <CameraOff className="size-10" aria-hidden />
                                <p className="text-xl font-semibold">
                                    Camera not available
                                </p>
                                <p>
                                    Scans need a photo. Check the camera and its
                                    browser permission, then reload.
                                </p>
                                <button
                                    className="rounded-md bg-white px-5 py-2 font-semibold text-seal-red"
                                    onClick={() => location.reload()}
                                >
                                    Reload
                                </button>
                            </div>
                        ) : (
                            <video
                                ref={video}
                                autoPlay
                                muted
                                playsInline
                                className="aspect-[4/3] w-full -scale-x-100 rounded-lg border-4 border-gold bg-black/30 object-cover"
                            />
                        )}
                        <div className="flex items-start gap-4">
                            <ScanLine
                                className="mt-0.5 size-9 shrink-0 text-gold"
                                aria-hidden
                            />
                            <div>
                                <p className="text-2xl font-semibold">
                                    Ready to scan
                                </p>
                                <p className="mt-1 text-lg text-white/85">
                                    Face the camera, then hold your ID to the
                                    scanner.
                                </p>
                            </div>
                        </div>
                        <form onSubmit={(event) => void submit(event)}>
                            <input
                                ref={input}
                                autoFocus
                                autoComplete="off"
                                aria-label="QR code"
                                placeholder="Or type your ID number"
                                className="h-14 w-full rounded-lg border-2 border-white/40 bg-white/10 px-5 text-lg outline-none placeholder:text-white/75 focus:border-gold"
                            />
                        </form>
                    </section>
                </main>
            </div>

            <div className="border-t-4 border-gold">
                <PostSections posts={posts} onOpen={open} />
            </div>
            <footer className="border-t-4 border-gold bg-seal-red px-6 py-8 text-center font-display text-lg font-extrabold tracking-wide">
                TAGUIG CITY UNIVERSITY
            </footer>

            <PostDialog ref={dialog} post={openPost} />
        </div>
    );
}
