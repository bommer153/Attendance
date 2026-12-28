# TCU Attendance

QR attendance for Taguig City University, built with Laravel 13, Inertia and React. Employees scan their ID at a kiosk that also shows announcements, news and events. Staff manage records, schedules, timesheets, devices and QR cards.

- [Install on your computer](#install-on-your-computer)
- [Install on a server](#install-on-a-server)
- [Update an installed copy](#update-an-installed-copy)
- [Common problems](#common-problems)
- [Rules](#rules)
- [Kiosk page and posts](#kiosk-page-and-posts)
- [API](#api)

## What you need

| Program  | Version                                                                                             |
| -------- | --------------------------------------------------------------------------------------------------- |
| PHP      | 8.3 or newer, with `curl`, `fileinfo`, `gd`, `mbstring`, `openssl`, `pdo_mysql` and `zip` turned on |
| Composer | 2                                                                                                   |
| Node.js  | 22.18 or newer, or 24.11 or newer                                                                   |
| MySQL    | 8                                                                                                   |
| Git      | any recent version                                                                                  |

On Windows, [Laragon](https://laragon.org) is an easy way to get PHP, Composer and MySQL. Check its PHP and Node.js versions against this table. Run the commands below in its terminal.

## Install on your computer

1. Download the code.

    ```bash
    git clone https://github.com/bommer153/Attendance.git tcu-attendance
    cd tcu-attendance
    ```

2. Start MySQL and create an empty database.

    ```bash
    mysql -u root -p -e "CREATE DATABASE tcu_attendance CHARACTER SET utf8mb4"
    ```

    If root has no password, as in a new Laragon, press Enter when asked. You can also create the database in HeidiSQL or phpMyAdmin.

3. Install the PHP packages and create the settings file.

    ```bash
    composer install
    cp .env.example .env
    php artisan key:generate
    ```

    In the Windows Command Prompt, use `copy` instead of `cp`.

4. Open `.env` and check the database settings.

    ```ini
    DB_DATABASE=tcu_attendance
    DB_USERNAME=root
    DB_PASSWORD=
    ```

5. Create the tables and add demo data.

    ```bash
    php artisan migrate --seed
    ```

6. Build the pages and start the app.

    ```bash
    npm install
    npm run build
    php artisan serve
    ```

7. Open the address it prints, usually http://localhost:8000. Use `localhost`, not `127.0.0.1`, and allow the camera when the browser asks.

| Demo login | Can use                                   |
| ---------- | ----------------------------------------- |
| `mis`      | Everything                                |
| `hr`       | Non-teaching attendance, employees, posts |
| `msu`      | Teaching attendance                       |
| `device`   | Devices and QR codes                      |

The password for all of them is `password`. To try a scan, open an employee, copy the number under the QR code, and type it into the kiosk.

When you change the code, run `npm run dev` in a second terminal so the pages update as you save.

## Install on a server

Point the web server (Apache or Nginx) at the `public` folder, never at the project folder itself. Use HTTPS, because browsers block the kiosk camera without it.

1. Download the code and create the database, as in steps 1 and 2 above. Use a separate database user with a strong password.

2. Install the packages and create the settings file.

    ```bash
    composer install --no-dev --optimize-autoloader
    cp .env.example .env
    php artisan key:generate
    ```

3. Edit `.env`. Keep this file private and never commit it.

    ```ini
    APP_ENV=production
    APP_DEBUG=false
    APP_URL=https://your-address
    DB_DATABASE=tcu_attendance
    DB_USERNAME=your-database-user
    DB_PASSWORD=your-database-password
    ```

4. Build the pages and create the tables. Do not add `--seed` here.

    ```bash
    npm ci
    npm run build
    php artisan migrate --force
    ```

5. Create the first administrator. It asks for a password: at least 12 characters, with upper and lower case letters, a number and a symbol.

    ```bash
    php artisan user:create-mis admin "Full Name"
    ```

6. Allow the computers that will use the system. **Until you do this, only the server itself can open the site.** Open the site on the server, log in, and add each computer under **Allowed IPs**.

7. Let the web server write to `storage` and `bootstrap/cache`. In `php.ini`, set `upload_max_filesize` to at least `6M` and `post_max_size` to at least `8M`, so pictures can be uploaded.

8. Cache the settings for speed. Run this again whenever you change `.env`.

    ```bash
    php artisan optimize
    ```

9. Open the site on each kiosk and allow the camera. Scan one ID to confirm the photo and time are saved.

Back up both the database and the `storage/app/private` folder. The folder holds the kiosk, employee and post pictures.

## Update an installed copy

Back up first, then run:

```bash
git pull
composer install --no-dev --optimize-autoloader
npm ci
npm run build
php artisan migrate --force
php artisan optimize
```

On your own computer, use `composer install` without the options and skip `php artisan optimize`. Reload the kiosk pages afterwards.

## Common problems

| What you see                                              | What to do                                                                                                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "This device is not allowed to use the attendance system" | Add the computer's IP address under **Allowed IPs**. **Logs**, then **Blocked devices**, shows the address.                                                  |
| "Camera not available"                                    | Use HTTPS or `localhost`, allow the camera in the browser, and close other programs that use it.                                                             |
| "Vite manifest not found"                                 | Run `npm run build`.                                                                                                                                         |
| "Unknown database" or "Access denied"                     | Create the database and check the `DB_` values in `.env`. On a server, run `php artisan optimize` again after changing them.                                 |
| A PHP extension is missing                                | Turn it on in `php.ini`, then restart the terminal and web server.                                                                                           |
| Every visitor has the same IP address                     | The site is behind a proxy. Set up [trusted proxies](https://laravel.com/docs/requests#configuring-trusted-proxies), or the IP limit does not work properly. |

## Rules

- First scan of the day is time in. Scans in the next hour are ignored. The next scan is time out. Later scans are ignored.
- Missed time outs stay empty until staff correct them. Each correction needs a reason and is logged.
- Late is first scan against the first scheduled start of the day. Undertime is time out against the last scheduled end. No grace period.
- Total hours is time out minus time in, including breaks between classes.
- MIS handles everyone, MSU teaching staff, HR non-teaching staff.
- Kiosk photos are in `storage/app/private/snap/Year/Month/Week`.

## Kiosk page and posts

- MIS and HR add announcements, news and events under **Posts**. Each can have a picture, a start and end time for showing it, and "Important, show first".
- The kiosk rotates the first five posts and lists the rest below. Open kiosks reload posts every minute.
- Events disappear when they are over. An event without an end time stays until the end of its day.

## API

`GET /api/posts` returns what the kiosk shows now, pinned first, then newest (up to 50). Add `?type=announcement`, `?type=news` or `?type=event` to filter. It is read-only and needs no login, but only allowed IPs can call it. Limit: 120 requests a minute per IP.

```json
{
    "data": [
        {
            "id": 2,
            "type": "event",
            "title": "General faculty meeting",
            "body": "...",
            "is_pinned": false,
            "image_url": null,
            "location": "Auditorium",
            "published_at": "2026-12-28T05:03:00+08:00",
            "starts_at": "2027-01-05T09:00:00+08:00",
            "ends_at": "2027-01-05T12:00:00+08:00"
        }
    ]
}
```

## Checks

`php artisan test`, `composer types:check`, `npm run check`, `npm run types:check`
