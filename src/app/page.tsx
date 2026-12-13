import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";

async function checkDatabase() {
  await connection(); // check on every visit, not once at build time
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return { ok: false, message: "Not configured: copy .env.example to .env.local" };
  }
  try {
    // Asks Supabase if it is up and accepts our key.
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: key },
      cache: "no-store",
    });
    return res.ok
      ? { ok: true, message: "Connected to Supabase" }
      : { ok: false, message: `Supabase answered ${res.status}: check the key` };
  } catch {
    return { ok: false, message: "Can't reach Supabase: check the URL" };
  }
}

// Shows whether the app can reach the database.
async function DatabaseStatus() {
  const db = await checkDatabase();
  return (
    <p className={`text-sm ${db.ok ? "text-green-700" : "text-red-700"}`}>
      Database: {db.message}
    </p>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 p-8">
      <h1 className="text-4xl font-bold">Hotel and Hostel Booking</h1>
      <p className="text-lg text-zinc-600">
        Owners list rooms. Guests book them online.
      </p>
      <Link
        href="/rooms"
        className="w-fit rounded-lg bg-zinc-900 px-5 py-3 font-medium text-white hover:bg-zinc-700"
      >
        Browse rooms
      </Link>
      <Suspense fallback={<p className="text-zinc-500">Database: checking...</p>}>
        <DatabaseStatus />
      </Suspense>
    </main>
  );
}
