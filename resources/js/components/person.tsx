import { Link } from '@inertiajs/react';
import type { InertiaLinkProps } from '@inertiajs/react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const initials = (name: string) =>
    (name.match(/\p{L}+/gu) ?? [])
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join('');

export default function Person({
    name,
    detail,
    href,
}: {
    name: string;
    detail?: string;
    href?: InertiaLinkProps['href'];
}) {
    return (
        <span className="flex items-center gap-3">
            <Avatar className="size-9">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {initials(name)}
                </AvatarFallback>
            </Avatar>
            <span className="grid">
                {href ? (
                    <Link
                        href={href}
                        className="font-medium whitespace-nowrap hover:text-primary hover:underline"
                    >
                        {name}
                    </Link>
                ) : (
                    <span className="font-medium">{name}</span>
                )}
                {detail && (
                    <span className="text-xs text-muted-foreground">
                        {detail}
                    </span>
                )}
            </span>
        </span>
    );
}
