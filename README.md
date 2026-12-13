# Hotel and Hostel Booking

Owners list rooms and guests book them online. Semester project 19.

**Live link:** _add after first deploy_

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
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open http://localhost:3000. The home page says whether the database is connected.

## Test logins

| Role  | Email | Password |
|-------|-------|----------|
| Admin | _tbd_ | _tbd_    |
| Owner | _tbd_ | _tbd_    |
| Guest | _tbd_ | _tbd_    |
