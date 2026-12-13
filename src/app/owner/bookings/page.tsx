import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/rooms";
import { StatusButton } from "@/components/StatusButton";
import { TIME_ZONE, todayInPakistan } from "@/lib/dates";

export const metadata: Metadata = { title: "Bookings · StayEasy" };

type Row = {
  id: number;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  status: "confirmed" | "checked_in" | "checked_out" | "cancelled";
  checked_in_at: string | null;
  checked_out_at: string | null;
  refund_amount: number | null;
  profiles: { full_name: string } | null;
  rooms: { name: string; properties: { name: string } | null } | null;
};

function formatDate(d: string) {
  return new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function formatTime(t: string) {
  return new Date(t).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });
}

function BookingRow({ b, action, note }: { b: Row; action?: React.ReactNode; note?: string }) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-semibold">
          {b.profiles?.full_name || "Guest"}
          <span className="font-normal text-zinc-400"> · #{b.id}</span>
        </p>
        <p className="text-sm text-zinc-600">
          {b.rooms?.name} · {b.rooms?.properties?.name}
        </p>
        <p className="text-sm">
          {formatDate(b.check_in)} → {formatDate(b.check_out)} · {b.guests} guest
          {b.guests > 1 ? "s" : ""} · {formatPrice(b.total_price)}
        </p>
        {note && <p className="text-xs text-zinc-500">{note}</p>}
      </div>
      {action}
    </li>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-xl font-semibold">
        {title} <span className="text-base font-normal text-zinc-500">({children.length})</span>
      </h2>
      {children.length ? (
        <ul className="flex flex-col gap-3">{children}</ul>
      ) : (
        <p className="text-sm text-zinc-500">{empty}</p>
      )}
    </section>
  );
}

async function OwnerBookings() {
  await requireUser(["owner"]);
  const supabase = await createClient();
  const today = todayInPakistan();

  // The database's security rules only return bookings at this owner's properties.
  const { data } = await supabase
    .from("bookings")
    .select(
      "id, check_in, check_out, guests, total_price, status, checked_in_at, checked_out_at, refund_amount, profiles(full_name), rooms(name, properties(name))",
    )
    .order("check_in")
    .returns<Row[]>();
  const bookings = data ?? [];

  const arriving = bookings.filter((b) => b.status === "confirmed" && b.check_in <= today);
  const staying = bookings.filter((b) => b.status === "checked_in");
  const upcoming = bookings.filter((b) => b.status === "confirmed" && b.check_in > today);
  const finished = bookings
    .filter((b) => b.status === "checked_out" || b.status === "cancelled")
    .reverse();

  return (
    <>
      <Section title="Arriving" empty="Nobody is due to arrive today.">
        {arriving.map((b) => (
          <BookingRow
            key={b.id}
            b={b}
            note={b.check_in < today ? "Late: was due " + formatDate(b.check_in) : "Due today"}
            action={<StatusButton bookingId={b.id} next="checked_in" />}
          />
        ))}
      </Section>

      <Section title="Staying now" empty="No guests are checked in.">
        {staying.map((b) => (
          <BookingRow
            key={b.id}
            b={b}
            note={
              (b.check_out <= today ? "Due to leave today · " : "") +
              (b.checked_in_at ? "Checked in " + formatTime(b.checked_in_at) : "")
            }
            action={<StatusButton bookingId={b.id} next="checked_out" />}
          />
        ))}
      </Section>

      <Section title="Upcoming" empty="No upcoming bookings.">
        {upcoming.map((b) => (
          <BookingRow
            key={b.id}
            b={b}
            action={<span className="text-sm text-zinc-500">Check-in from {formatDate(b.check_in)}</span>}
          />
        ))}
      </Section>

      <Section title="Finished and cancelled" empty="Nothing here yet.">
        {finished.map((b) => (
          <BookingRow
            key={b.id}
            b={b}
            note={
              b.status === "cancelled"
                ? `Cancelled · refunded ${formatPrice(b.refund_amount ?? 0)}`
                : b.checked_out_at
                  ? "Checked out " + formatTime(b.checked_out_at)
                  : "Checked out"
            }
            action={
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  b.status === "cancelled" ? "bg-red-100 text-red-700" : "bg-zinc-100 text-zinc-700"
                }`}
              >
                {b.status === "cancelled" ? "Cancelled" : "Checked out"}
              </span>
            }
          />
        ))}
      </Section>
    </>
  );
}

export default function OwnerBookingsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Bookings</h1>
        <Link href="/owner" className="text-sm text-zinc-600 hover:underline">
          My properties →
        </Link>
      </div>
      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <OwnerBookings />
      </Suspense>
    </main>
  );
}
