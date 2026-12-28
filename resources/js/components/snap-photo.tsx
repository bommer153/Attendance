import { Image } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { photo } from '@/routes/attendance';

export default function SnapPhoto({
    attendanceId,
    type,
    name,
    thumbnail = false,
}: {
    attendanceId: number;
    type: 'in' | 'out';
    name: string;
    thumbnail?: boolean;
}) {
    const src = photo.url({ attendance: attendanceId, type });
    const label = `${name}, time ${type} photo`;

    return (
        <Dialog>
            <DialogTrigger
                className="ml-2 align-middle text-muted-foreground hover:text-foreground print:hidden"
                aria-label={label}
            >
                {thumbnail ? (
                    <img
                        src={src}
                        alt={label}
                        loading="lazy"
                        className="mt-1 size-28 rounded object-cover"
                    />
                ) : (
                    <Image className="size-4" />
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>{name}</DialogTitle>
                <DialogDescription>Time {type} photo</DialogDescription>
                <img src={src} alt={label} className="w-full rounded" />
            </DialogContent>
        </Dialog>
    );
}
