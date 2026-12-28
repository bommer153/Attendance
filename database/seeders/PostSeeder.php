<?php

namespace Database\Seeders;

use App\Enums\PostType;
use App\Models\Post;
use Illuminate\Database\Seeder;

class PostSeeder extends Seeder
{
    /** Sample posts for local development only. */
    public function run(): void
    {
        if (! app()->isLocal()) {
            $this->command->warn('Skipped: sample posts are for local development only.');

            return;
        }

        $day = fn (int $days, string $time) => today()->addDays($days)->setTimeFromTimeString($time);

        foreach ([
            [PostType::Announcement, 'Bring your ID every day', "Scan your own ID when you arrive and before you leave.\n\nIf your ID is lost or damaged, go to the MIS office for a new QR code.", ['is_pinned' => true]],
            [PostType::Event, 'General faculty meeting', "All full-time and part-time teachers are requested to attend.\n\nPlease submit agenda items to your department head before the meeting.", ['starts_at' => $day(8, '09:00'), 'ends_at' => $day(8, '12:00'), 'location' => 'Auditorium']],
            [PostType::News, 'New attendance system now in use', "Time in and time out are now recorded with a QR code and a photo.\n\nYour office can print your daily time record for any month."],
            [PostType::Announcement, 'Submit your updated class schedule', 'Part-time teachers must submit their schedule for the new term to MSU so that late and undertime are computed correctly.'],
            [PostType::Event, 'Staff wellness day', 'Free health checks and a short exercise program for all personnel. Wear comfortable clothes.', ['starts_at' => $day(15, '07:30'), 'ends_at' => $day(15, '11:30'), 'location' => 'Covered court']],
            [PostType::Event, 'Training: using the timesheet', 'A short session for department staff on reading and printing timesheets.', ['starts_at' => $day(22, '13:00'), 'location' => 'Computer laboratory 1']],
            [PostType::News, 'Library extends its opening hours', 'The library stays open until 7:00 PM on weekdays during examination weeks.'],
            [PostType::News, 'Timesheets can now be printed by half month', 'Choose 1st half or 2nd half on the timesheet page before printing.'],
        ] as $i => $post) {
            [$type, $title, $body] = $post;
            Post::create([
                'type' => $type, 'title' => $title, 'body' => $body, 'published_at' => now()->subHours($i * 7), ...($post[3] ?? []),
            ]);
        }
    }
}
