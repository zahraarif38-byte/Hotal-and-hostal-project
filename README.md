# Hotel and Hostel Booking

Owners list rooms and guests book them online. Semester project 19.

**Live link:** https://hotal-and-hostal-project.vercel.app

**Team:** Zahra Arif, Areesha Malaika

## Features

- Rooms with photos, amenities and prices
- Availability calendar
- Double booking blocked by the database
- Cancellations with refund rules
- Check-in and check-out
- Reviews
- Login with roles: guest, owner, admin, plus an admin dashboard

## Tech

- [Next.js](https://nextjs.org) (App Router, TypeScript, Tailwind CSS)
- [Supabase](https://supabase.com) (PostgreSQL database, login, photo storage)
- Deployed on [Vercel](https://vercel.com)

## Setup

1. Install [Node.js](https://nodejs.org) 20 or newer.
2. Install packages:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` and fill in the values from
   Supabase → Project Settings → API Keys.
4. Set up the database (once per Supabase project): in Supabase, open
   SQL Editor → New query, and run each file in
   [`supabase/migrations/`](supabase/migrations/) in number order
   (`001_schema.sql`, then `002_grants.sql`, and so on).
5. Start the app:
   ```bash
   npm run dev
   ```
6. Open http://localhost:3000. The home page says whether the database is connected.

## Database

| Table | What it holds |
|-------|---------------|
| `profiles` | Each user's name and role (guest, owner, admin) |
| `properties` | Hotels and hostels, each with an owner |
| `rooms` | Rooms with price, amenities and photos |
| `refund_rules` | How much is refunded when a guest cancels, by hours before check-in |
| `bookings` | Stays; overlapping bookings for one room are blocked by the `no_double_booking` rule |
| `reviews` | One review per stay, only after check-out |

To see the double-booking rule work, run
[`supabase/tests/double_booking_test.sql`](supabase/tests/double_booking_test.sql)
in the SQL Editor. It cleans up after itself.

## Test logins

| Role  | Email | Password |
|-------|-------|----------|
| Admin | _tbd_ | _tbd_    |
| Owner | _tbd_ | _tbd_    |
| Guest | _tbd_ | _tbd_    |
