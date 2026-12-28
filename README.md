# Hyphenate Rooms

A focused room-booking app for the New York office. Pick a time, choose an available room, and book. Includes the 11 Floor 9 spaces, a floor plan, capacity and layout filters, a daily schedule, favorites, check-in, early release, and invitees.

This repository is the standalone **Next.js + PostgreSQL** version for Vercel. It uses Google work-account sign-in. The existing ChatGPT-hosted app remains a separate deployment; its bookings and login identities are not copied here.

## Interactive demo

Open **/demo** for a self-contained sample workspace. No sign-in, database, or Google configuration is needed to try this route. It contains the Floor 9 rooms, a populated sample workday, booking, editing, cancellation, check-in, early release, and invitation previews.

The clock stays at 10:15 AM New York time on the current or next weekday. Demo changes are saved only in the current browser tab and can be cleared with Reset demo. Demo actions never call the real booking API, send invitations, or change calendars. Use sample email addresses when presenting.

The responsive interface includes room recommendations, next available times, availability filtering, and a booking sheet on phones. The demo is a working product preview; company rollout still requires the real room inventory, approved access, and Google Calendar synchronization. App Store distribution is a separate release.

Run the demo logic checks with `node scripts/verify-demo.mjs`.

## Install on a phone

Rooms is an installable web app. It needs no app store or developer account. Send staff to **/install** for iPhone and Android steps.

- It must be served over HTTPS. Vercel does this.
- `public/sw.js` only shows an offline page when a page can't load. It never stores pages, scripts or bookings.
- Before rollout, test Google sign-in and the calendar file from the installed app on a real iPhone and Android phone.

## What works

- All dates and schedules use **America/New_York**: EST in winter, EDT in summer.
- Shared bookings live in PostgreSQL, with server-side ownership and availability checks.
- Concurrent writes are serialized with a PostgreSQL transaction lock, preventing double bookings across app instances.
- Room capacity, 15–120 minute duration, office hours (8 AM–7 PM), and a 30-day booking window are enforced.
- An organizer cannot reserve two rooms at the same time.
- Reservations without check-in stop blocking rooms 10 minutes after their start. Availability updates every 15 seconds.
- Meeting titles and invitee addresses are visible only to the organizer in this app.
- Approved Google accounts only. An empty access list denies sign-in.

## Calendar invitations: current behavior

Add guest email addresses while booking. After the room is reserved, **Review invitation** opens a prepared Google Calendar event with the guests, room, title, time, and busy status. The organizer must **Save and Send in Google Calendar**.

This is a handoff, not automatic calendar synchronization:
- Adding an invitee alone does not send an invitation or block their calendar.
- Guests' acceptance and Google Calendar settings determine how invitations appear on their calendars.
- The app does not read guests' availability or RSVP status.
- Edits and cancellations must also be made in the existing Google Calendar event. The app reminds the organizer.
- Reopening the prepared invitation can create a duplicate; edit an existing Google event instead if it was already sent.
- Downloading an .ics file is a personal copy, not an invitation.
- A no-show releases the room in this app; it does not cancel the Google event.

Automatic sending and reliable update/cancellation sync require a separate Google Calendar API integration with consent, securely stored credentials, saved event IDs, retries, and reconciliation. That integration is not implemented.

## Deploy on Vercel

1. Import **lebedeval2208-svg/hyphenate-rooms** into Vercel. Select the **Next.js** framework, repository root, and Node.js **22.x** or newer. Use the default build command, `npm run build`.
2. Create a PostgreSQL database, for example through the Neon integration in Vercel's Marketplace. Choose a US East region close to the office and configure Vercel functions nearby. Copy its pooled connection URL into `DATABASE_URL`. Keep TLS verification enabled as specified by the provider.
3. Create a **Google OAuth Web application** in Google Cloud. If this is for the company only, use its Workspace organization and an internal audience. Register these authorized redirect URIs:
   - `https://YOUR-VERCEL-DOMAIN/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google` for local development
4. Add these Vercel environment variables:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | PostgreSQL pooled connection URL |
   | `AUTH_SECRET` | Random secret, generated using the command below |
   | `AUTH_GOOGLE_ID` | Google OAuth client ID |
   | `AUTH_GOOGLE_SECRET` | Google OAuth client secret |
   | `AUTH_URL` | Exact production origin, e.g. `https://YOUR-VERCEL-DOMAIN` |
   | `ALLOWED_GOOGLE_DOMAINS` | Actual company Workspace domain(s), separated by commas |
   | `ALLOWED_EMAILS` | Optional specific approved accounts, separated by commas |

   Do not include `https://` or `@` in allowed domains. Domain access checks Google's verified Workspace `hd` claim, not just an email suffix. Do not put credentials in variables beginning with `NEXT_PUBLIC_`.
5. Set `DATABASE_URL` in a local `.env.local` and run `npm run db:migrate` once, or run `db/001-bookings.sql` in the database provider's SQL editor. The migration is repeatable and does not delete existing bookings. It is deliberately separate from the Vercel build, so preview builds cannot silently modify production data.
6. Deploy/redeploy. Verify Google sign-in, then book, edit, and cancel a test reservation. Check a second approved account sees the reservation but cannot change it or see its title/guest list.
7. Use a separate database and OAuth configuration for preview environments. Do not let preview builds write to production reservations.

Generate a secret locally:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

The app builds without credentials; sign-in and booking remain unavailable until setup is complete. No Google Calendar write scopes are requested by this version.

Official setup references: [Vercel databases](https://vercel.com/docs/marketplace-storage), [Google provider configuration](https://authjs.dev/getting-started/providers/google), [Google OAuth setup](https://developers.google.com/identity/protocols/oauth2/web-server).

## Run locally

Requires Node.js 22.13+ and PostgreSQL.

```sh
npm ci
cp .env.example .env.local
# Fill in your own development configuration.
npm run db:migrate
npm run dev
```

Open http://localhost:3000.

## Checks

```sh
npm test
npm run typecheck
npm run build
```

Tests start a disposable local PostgreSQL instance using the development-only `embedded-postgres` package. They cover concurrent room conflicts, personal overlaps, adjacent bookings, ownership, guest privacy, capacity, invitee validation, edits, check-in, early release, cancellation, and no-show reuse. Other tests cover winter/summer/DST time handling, invitation fields, and the account allowlist. No test sends calendar invitations.

The embedded database package needs its normal post-install script to create local binary symlinks. If your package manager blocks dependency scripts, allow the installed `@embedded-postgres/<your-platform>` package's post-install script before running tests. Do not run these tests as root.

## Customize the office

Edit `app/rooms.ts` to set real room names, capacities, floors, equipment, accessibility, and descriptions. Room names are suggestions and pod and lounge seat counts are estimates: confirm them before launch. If you add or move a room, update its position in `app/floor-plan.tsx`.

## Operations and limits

- Each write takes the same short PostgreSQL advisory lock. This is a simple, safe choice for approximately 100 employees; future direct database writers must respect that lock.
- Reservation expiry is computed on reads/writes, so no scheduled job is required.
- Sign-in lasts 30 days on each device. Removing a domain or email from the allowlist also invalidates access on subsequent requests.
- The app does not store Google access or refresh tokens.
- Set your database provider's backup and retention policy before team rollout.
- Existing bookings on the ChatGPT-hosted app require a deliberate data migration and user identity mapping if you need to preserve them on Vercel.
