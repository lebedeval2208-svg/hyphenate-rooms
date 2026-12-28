# Hyphenate Rooms phone app: design

Status: approved 2026-12-28. Branch: `phone-app` (from `main` at 31d2a7e). Local only until a push is explicitly requested.

## Intent
Let Hyphenate staff book rooms from an app icon on iPhone and Android, without paid Apple or Google developer accounts.

## Goals
- Installable from the browser (PWA), hosted on the existing Vercel project.
- The newer `latest-demo` design working with `main`'s real sign-in, API and database.
- Comfortable on phones: safe areas, no zoom on field focus, visible sign-out.

## Non-goals
App stores, native code, check-in reminders, automatic calendar sync, offline booking.

## Anti-goals
- Losing or weakening the server's sign-in and booking rules.
- Showing stale availability, or demo wording in the real app.
- Changing `main` or `latest-demo`.

## Approaches
1. **New design on `main`'s backend, then PWA (chosen).** Real bookings and current screens; later `latest-demo` changes must be ported.
2. PWA on `main` as is. Less work, but polishes screens about to be replaced.
3. PWA on `latest-demo`. Current screens, but no real bookings.

Expo/native was ruled out earlier: iPhone distribution needs a paid account.

## Design
- **UI port:** bring over `rooms-app`, `floor-plan`, `room-drawing`, `rooms`, `demo-bookings`, `invitees`, `globals.css` and `journey.css`. Keep Next.js, `auth.ts`, `lib/`, `db/`, the API and existing tests. Do not take the static build files or deletions.
- **Real vs demo wording:** confirmation, calendar file, invitations and help text must be correct in both modes. `/demo` stays, clearly labelled.
- **Install:** manifest, PNG icons (including maskable and Apple touch), full-screen metadata, `/install` with iPhone and Android steps and an install button where supported.
- **Offline:** service worker provides an offline page for failed navigations only. It never caches API, auth or signed-in pages. Booking is disabled while offline.
- **Phone layout:** `viewport-fit=cover`, safe-area insets, 16px or larger fields on phones, sign-out reachable on phones.
- **Sessions:** 30 days instead of 8 hours. The allowlist is still rechecked on every request. Tradeoff: a lost, unlocked phone stays signed in longer.

## To confirm before launch
- The 11 Floor 9 room names (marked "suggested") and pod/lounge seat counts (marked "provisional").
- Google OAuth, database and environment settings in Vercel.
- Google sign-in from the installed app on a real iPhone and Android.

## Testing
Existing booking and core tests, demo checks, typecheck, production build, new tests for changed behaviour, and browser checks at phone sizes.

## Left to the builder
File structure, icon artwork derived from the existing favicon, and exact copy.
