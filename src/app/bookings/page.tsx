import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/rooms";
import { RoomPhoto } from "@/components/RoomPhoto";
import { CancelBookingButton } from "@/components/CancelBookingButton";
import { ReviewForm } from "@/components/ReviewForm";
import { Stars } from "@/components/Stars";
import { hoursUntil, refundPercent, type RefundRule } from "@/lib/refunds";

export const metadata: Metadata = { title: "My bookings · StayEasy" };

type Booking = {
  id: number;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  status: "confirmed" | "checked_in" | "checked_out" | "cancelled";
  refund_amount: number | null;
  reviews: { rating: number } | { rating: number }[] | null;
  rooms: { id: number; name: string; photos: string[]; property_id: number; properties: { name: string; city: string } | null } | null;
};

const statusStyle: Record<Booking["status"], string> = {
  confirmed: "bg-green-100 text-green-800",
  checked_in: "bg-blue-100 text-blue-800",
  checked_out: "bg-zinc-100 text-zinc-700",
  cancelled: "bg-red-100 text-red-700",
};

function formatDate(d: string) {
  return new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC", // a plain date: show it exactly as stored
  });
}

function nights(b: Booking) {
  return (Date.parse(b.check_out) - Date.parse(b.check_in)) / 86_400_000;
}

async function BookingList({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const user = await requireUser();
  const { new: newId } = await searchParams;
  const supabase = await createClient();

  const { data: bookings } = await supabase
    .from("bookings")
    .select(
      "id, check_in, check_out, guests, total_price, status, refund_amount, reviews(rating), rooms(id, name, photos, property_id, properties(name, city))",
    )
    .eq("guest_id", user.id)
    .order("check_in", { ascending: false })
    .returns<Booking[]>();

  // Refund rules for the properties these bookings are at, to preview refunds.
  const propertyIds = [...new Set((bookings ?? []).map((b) => b.rooms?.property_id))];
  const { data: rules } = await supabase
    .from("refund_rules")
    .select("property_id, min_hours_before, refund_percent")
    .in("property_id", propertyIds.length ? propertyIds : [0]);

  function refundPreview(b: Booking) {
    const own = (rules ?? []).filter((r) => r.property_id === b.rooms?.property_id) as RefundRule[];
    const percent = refundPercent(own, hoursUntil(b.check_in));
    return { percent, amount: Math.round(Number(b.total_price) * percent) / 100 };
  }

  return (
    <>
      {newId && (
        <p role="status" className="mb-6 rounded-lg bg-green-50 px-4 py-3 text-green-800">
          Booking confirmed! Your booking number is <strong>#{newId}</strong>.
        </p>
      )}
      {!bookings?.length ? (
        <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-zinc-600">
          No bookings yet.{" "}
          <Link href="/rooms" className="font-medium text-zinc-900 underline">
            Browse rooms
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {bookings.map((b) => (
            <li
              key={b.id}
              className={`flex gap-4 rounded-xl border p-3 ${
                String(b.id) === newId ? "border-green-400" : "border-zinc-200"
              }`}
            >
              <RoomPhoto
                path={b.rooms?.photos[0]}
                alt={b.rooms?.name ?? ""}
                className="h-24 w-32 shrink-0 rounded-lg"
              />
              <div className="flex flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/rooms/${b.rooms?.id}`} className="font-semibold hover:underline">
                    {b.rooms?.name}
                  </Link>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyle[b.status]}`}
                  >
                    {b.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-sm text-zinc-600">
                  {b.rooms?.properties?.name} · {b.rooms?.properties?.city}
                </p>
                <p className="text-sm">
                  {formatDate(b.check_in)} → {formatDate(b.check_out)} · {nights(b)} night
                  {nights(b) > 1 ? "s" : ""} · {b.guests} guest{b.guests > 1 ? "s" : ""}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">{formatPrice(b.total_price)}</span>
                  {b.status === "cancelled" && b.refund_amount !== null && (
                    <span className="text-zinc-600"> · refunded {formatPrice(b.refund_amount)}</span>
                  )}
                  <span className="text-zinc-400"> · #{b.id}</span>
                </p>
                {b.status === "checked_out" &&
                  (() => {
                    const review = Array.isArray(b.reviews) ? b.reviews[0] : b.reviews;
                    return review ? (
                      <p className="text-sm text-zinc-600">
                        Your review: <Stars rating={review.rating} />
                      </p>
                    ) : (
                      <ReviewForm bookingId={b.id} />
                    );
                  })()}
                {b.status === "confirmed" && (
                  <CancelBookingButton
                    bookingId={b.id}
                    refundAmount={refundPreview(b).amount}
                    refundPercent={refundPreview(b).percent}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">My bookings</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <BookingList searchParams={searchParams as Promise<{ new?: string }>} />
      </Suspense>
    </main>
  );
}
