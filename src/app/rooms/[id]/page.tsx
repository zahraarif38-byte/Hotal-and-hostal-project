import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { RoomPhoto } from "@/components/RoomPhoto";
import { RoomBooking } from "@/components/RoomBooking";
import { describePolicy } from "@/lib/refunds";
import { Stars } from "@/components/Stars";
import { TIME_ZONE, todayInPakistan } from "@/lib/dates";
import { getCurrentUser } from "@/lib/auth";

async function RoomDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: room } = await supabase
    .from("rooms")
    .select(
      "id, name, description, price_per_night, capacity, amenities, photos, is_active, property_id, properties(name, type, city, address, description)",
    )
    .eq("id", Number(id))
    .single();

  if (!room) notFound();
  const user = await getCurrentUser();
  const today = todayInPakistan();

  // Booked dates from today on (no guest details, see room_busy_dates in 001_schema.sql).
  const { data: busy } = await supabase
    .from("room_busy_dates")
    .select("check_in, check_out")
    .eq("room_id", room.id)
    .gt("check_out", today);

  const { data: rules } = await supabase
    .from("refund_rules")
    .select("min_hours_before, refund_percent")
    .eq("property_id", room.property_id);

  // Public reviews (see room_reviews in 005_room_reviews.sql).
  const { data: reviews } = await supabase
    .from("room_reviews")
    .select("id, rating, comment, created_at, guest_first_name")
    .eq("room_id", room.id)
    .order("created_at", { ascending: false });
  const average = reviews?.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;
  const property = room.properties as unknown as {
    name: string;
    type: string;
    city: string;
    address: string;
    description: string;
  } | null;

  const [first, ...rest] = room.photos as string[];

  return (
    <>
      <Link href="/rooms" className="text-sm text-zinc-600 hover:underline">
        ← All rooms
      </Link>
      <h1 className="mt-2 text-3xl font-bold">{room.name}</h1>
      <p className="text-zinc-600">
        {property?.name} · <span className="capitalize">{property?.type}</span> · {property?.city}
        {reviews && reviews.length > 0 && (
          <>
            {" "}
            · <Stars rating={average} /> {average.toFixed(1)} ({reviews.length} review
            {reviews.length > 1 ? "s" : ""})
          </>
        )}
      </p>
      {!room.is_active && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          This room is currently not available for booking.
        </p>
      )}

      <div className="mt-6 grid gap-2 sm:grid-cols-4 sm:grid-rows-2">
        <RoomPhoto
          path={first}
          alt={room.name}
          className="aspect-[4/3] w-full rounded-xl sm:col-span-2 sm:row-span-2 sm:h-full"
        />
        {rest.slice(0, 4).map((p) => (
          <RoomPhoto key={p} path={p} alt={room.name} className="aspect-[4/3] w-full rounded-xl" />
        ))}
      </div>

      <RoomBooking
        bookings={busy ?? []}
        roomId={room.id}
        pricePerNight={Number(room.price_per_night)}
        capacity={room.capacity}
        isActive={room.is_active}
        today={today}
        loggedIn={!!user}
        details={
          <>
            {room.description && <p className="text-zinc-700">{room.description}</p>}
            {room.amenities.length > 0 && (
              <section>
                <h2 className="mb-2 text-lg font-semibold">Amenities</h2>
                <ul className="grid grid-cols-2 gap-2 text-zinc-700">
                  {(room.amenities as string[]).map((a) => (
                    <li key={a}>✓ {a}</li>
                  ))}
                </ul>
              </section>
            )}
            {property?.address && (
              <section>
                <h2 className="mb-2 text-lg font-semibold">Location</h2>
                <p className="text-zinc-700">
                  {property.address}, {property.city}
                </p>
              </section>
            )}
            <section>
              <h2 className="mb-2 text-lg font-semibold">
                Reviews
                {reviews && reviews.length > 0 && (
                  <span className="ml-2 text-base font-normal text-zinc-600">
                    <Stars rating={average} /> {average.toFixed(1)} · {reviews.length} review
                    {reviews.length > 1 ? "s" : ""}
                  </span>
                )}
              </h2>
              {!reviews?.length ? (
                <p className="text-zinc-600">No reviews yet.</p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {reviews.map((r) => (
                    <li key={r.id} className="border-b border-zinc-100 pb-4 last:border-0">
                      <p className="text-sm">
                        <Stars rating={r.rating} />{" "}
                        <span className="font-medium">{r.guest_first_name || "Guest"}</span>
                        <span className="text-zinc-500">
                          {" "}
                          ·{" "}
                          {new Date(r.created_at).toLocaleDateString("en-GB", {
                            month: "long",
                            year: "numeric",
                            timeZone: TIME_ZONE,
                          })}
                        </span>
                      </p>
                      {r.comment && <p className="mt-1 text-zinc-700">{r.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section>
              <h2 className="mb-2 text-lg font-semibold">Cancellation policy</h2>
              <ul className="list-inside list-disc text-zinc-700">
                {describePolicy(rules ?? []).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          </>
        }
      />
    </>
  );
}

export default function RoomPage({ params }: PageProps<"/rooms/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <RoomDetails params={params} />
      </Suspense>
    </main>
  );
}
