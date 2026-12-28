export type PostType = 'announcement' | 'news' | 'event';

export type Post = {
    id: number;
    type: PostType;
    title: string;
    body: string;
    is_pinned: boolean;
    image_url: string | null;
    published_at: string;
    starts_at: string | null;
    ends_at: string | null;
    location: string | null;
};
