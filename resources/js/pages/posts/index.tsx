import { Form, Head, router } from '@inertiajs/react';
import { CalendarClock, Eye, EyeOff, Megaphone, Pin, Plus } from 'lucide-react';
import { useState } from 'react';
import {
    destroy,
    index,
    store,
    update,
} from '@/actions/App/Http/Controllers/PostController';
import ConfirmButton from '@/components/confirm-button';
import EmptyState from '@/components/empty-state';
import Field from '@/components/field';
import FilterBar from '@/components/filter-bar';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Table, Td, Th } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatEventTime, formatTime } from '@/lib/format';
import { postStyles } from '@/lib/post-styles';
import { cn } from '@/lib/utils';
import type { Option, Paginated, Post } from '@/types';

type PostRow = Post & {
    expires_at: string | null;
    status: 'showing' | 'scheduled' | 'ended';
};

const statuses = {
    showing: { label: 'Showing', tone: 'good', icon: Eye },
    scheduled: { label: 'Scheduled', tone: 'info', icon: CalendarClock },
    ended: { label: 'Ended', tone: 'neutral', icon: EyeOff },
} as const;

/** The value a datetime-local input expects */
const inputTime = (value?: string | null) => value?.slice(0, 16);

function PostDialog({ post, types }: { post?: PostRow; types: Option[] }) {
    const [open, setOpen] = useState(false);
    const [type, setType] = useState<string>(post?.type ?? 'announcement');

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {post ? (
                    <Button variant="ghost" size="sm">
                        Edit
                    </Button>
                ) : (
                    <Button>
                        <Plus /> Add post
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
                <DialogTitle>{post ? 'Edit post' : 'Add post'}</DialogTitle>
                <DialogDescription>
                    Open kiosks show changes within a minute.
                </DialogDescription>
                <Form
                    {...(post ? update.form(post.id) : store.form())}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="grid gap-4 sm:grid-cols-2"
                >
                    {({ errors, processing }) => (
                        <>
                            <Field label="Type" error={errors.type}>
                                <NativeSelect
                                    name="type"
                                    value={type}
                                    onChange={(event) =>
                                        setType(event.target.value)
                                    }
                                >
                                    {types.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
                                <input
                                    type="checkbox"
                                    name="is_pinned"
                                    value="1"
                                    defaultChecked={post?.is_pinned}
                                    className="size-4 accent-primary"
                                />
                                Important, show first
                            </label>
                            <Field
                                label="Title"
                                error={errors.title}
                                className="sm:col-span-2"
                            >
                                <Input
                                    name="title"
                                    required
                                    maxLength={150}
                                    defaultValue={post?.title}
                                />
                            </Field>
                            <Field
                                label="Text"
                                error={errors.body}
                                className="sm:col-span-2"
                            >
                                <Textarea
                                    name="body"
                                    required
                                    maxLength={5000}
                                    defaultValue={post?.body}
                                />
                            </Field>
                            {type === 'event' && (
                                <>
                                    <Field
                                        label="Starts"
                                        error={errors.starts_at}
                                    >
                                        <Input
                                            type="datetime-local"
                                            name="starts_at"
                                            required
                                            defaultValue={inputTime(
                                                post?.starts_at,
                                            )}
                                        />
                                    </Field>
                                    <Field
                                        label="Ends (optional)"
                                        error={errors.ends_at}
                                    >
                                        <Input
                                            type="datetime-local"
                                            name="ends_at"
                                            defaultValue={inputTime(
                                                post?.ends_at,
                                            )}
                                        />
                                    </Field>
                                    <Field
                                        label="Place (optional)"
                                        error={errors.location}
                                        className="sm:col-span-2"
                                    >
                                        <Input
                                            name="location"
                                            defaultValue={post?.location ?? ''}
                                        />
                                    </Field>
                                </>
                            )}
                            <Field
                                label="Show from (empty means now)"
                                error={errors.published_at}
                            >
                                <Input
                                    type="datetime-local"
                                    name="published_at"
                                    defaultValue={inputTime(post?.published_at)}
                                />
                            </Field>
                            <Field
                                label="Show until (optional)"
                                error={errors.expires_at}
                            >
                                <Input
                                    type="datetime-local"
                                    name="expires_at"
                                    defaultValue={inputTime(post?.expires_at)}
                                />
                            </Field>
                            <Field
                                label={
                                    post?.image_url
                                        ? 'Replace picture (JPG, PNG or WebP, up to 5 MB)'
                                        : 'Picture (optional, JPG, PNG or WebP, up to 5 MB)'
                                }
                                error={errors.image}
                                className="sm:col-span-2"
                            >
                                <Input
                                    type="file"
                                    name="image"
                                    accept="image/jpeg,image/png,image/webp"
                                />
                            </Field>
                            {post?.image_url && (
                                <div className="flex items-center gap-4 sm:col-span-2">
                                    <img
                                        src={post.image_url}
                                        alt="Current"
                                        className="h-16 rounded-md"
                                    />
                                    <label className="flex items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            name="remove_image"
                                            value="1"
                                            className="size-4 accent-primary"
                                        />
                                        Remove this picture
                                    </label>
                                </div>
                            )}
                            <Button
                                disabled={processing}
                                className="sm:col-span-2"
                            >
                                Save post
                            </Button>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

export default function PostsIndex({
    filters,
    types,
    posts,
}: {
    filters: { search?: string | null; type?: string | null };
    types: Option[];
    posts: Paginated<PostRow>;
}) {
    return (
        <>
            <Head title="Posts" />
            <PageHeader
                title="Posts"
                description="Announcements, news and events on the kiosk page."
            >
                <PostDialog types={types} />
            </PageHeader>

            <FilterBar
                action={index.url()}
                active={!!(filters.search || filters.type)}
            >
                <Field label="Search" className="w-full sm:flex-1">
                    <Input
                        type="search"
                        name="search"
                        placeholder="Title"
                        defaultValue={filters.search ?? ''}
                    />
                </Field>
                <Field label="Type" className="w-full sm:w-44">
                    <NativeSelect name="type" defaultValue={filters.type ?? ''}>
                        <option value="">All types</option>
                        {types.map((type) => (
                            <option key={type.value} value={type.value}>
                                {type.label}
                            </option>
                        ))}
                    </NativeSelect>
                </Field>
            </FilterBar>

            <Table>
                <thead>
                    <tr>
                        <Th>Post</Th>
                        <Th>Status</Th>
                        <Th>Shown</Th>
                        <Th>
                            <span className="sr-only">Actions</span>
                        </Th>
                    </tr>
                </thead>
                <tbody>
                    {posts.data.map((post) => {
                        const {
                            label,
                            icon: Icon,
                            field,
                        } = postStyles[post.type];
                        const status = statuses[post.status];

                        return (
                            <tr key={post.id}>
                                <Td>
                                    <div className="flex min-w-64 items-center gap-4">
                                        {post.image_url ? (
                                            <img
                                                src={post.image_url}
                                                alt=""
                                                className="h-12 w-16 shrink-0 rounded-md object-cover"
                                            />
                                        ) : (
                                            <span
                                                className={cn(
                                                    'grid h-12 w-16 shrink-0 place-items-center rounded-md',
                                                    field,
                                                )}
                                            >
                                                <Icon
                                                    className="size-5"
                                                    aria-hidden
                                                />
                                            </span>
                                        )}
                                        <div>
                                            <p className="flex items-center gap-1.5 font-medium">
                                                {post.title}
                                                {post.is_pinned && (
                                                    <Pin
                                                        className="size-3.5 shrink-0"
                                                        aria-label="Important"
                                                    />
                                                )}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {label}
                                                {post.starts_at &&
                                                    `, ${formatEventTime(post.starts_at, post.ends_at)}`}
                                            </p>
                                        </div>
                                    </div>
                                </Td>
                                <Td>
                                    <StatusBadge
                                        tone={status.tone}
                                        icon={status.icon}
                                    >
                                        {status.label}
                                    </StatusBadge>
                                </Td>
                                <Td className="whitespace-nowrap text-muted-foreground">
                                    From {formatDate(post.published_at)}{' '}
                                    {formatTime(post.published_at)}
                                    {post.expires_at && (
                                        <>
                                            <br />
                                            Until {formatDate(
                                                post.expires_at,
                                            )}{' '}
                                            {formatTime(post.expires_at)}
                                        </>
                                    )}
                                </Td>
                                <Td className="text-right whitespace-nowrap">
                                    <PostDialog
                                        key={`${post.type}${post.image_url}`}
                                        post={post}
                                        types={types}
                                    />
                                    <ConfirmButton
                                        title={`Delete "${post.title}"?`}
                                        description="It disappears from the kiosk page and cannot be restored."
                                        action="Delete post"
                                        onConfirm={() =>
                                            router.delete(destroy(post.id), {
                                                preserveScroll: true,
                                            })
                                        }
                                    >
                                        Delete
                                    </ConfirmButton>
                                </Td>
                            </tr>
                        );
                    })}
                    {posts.data.length === 0 && (
                        <tr>
                            <Td colSpan={4}>
                                <EmptyState
                                    icon={Megaphone}
                                    title="No posts found"
                                    description="Add an announcement, news item or event to show it on the kiosk page."
                                />
                            </Td>
                        </tr>
                    )}
                </tbody>
            </Table>
            <Pagination page={posts} />
        </>
    );
}

PostsIndex.layout = {
    breadcrumbs: [{ title: 'Posts', href: index() }],
};
