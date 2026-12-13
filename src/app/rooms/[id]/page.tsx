import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/rooms";
import { RoomPhoto } from "@/components/RoomPhoto";
import { BookingForm } from "@/components/BookingForm";
import { getCurrentUser } from "@/lib/auth";

async function RoomDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: room } = await supabase
    .from("rooms")
    .select(
      "id, name, description, price_per_night, capacity, amenities, photos, is_active, properties(name, type, city, address, description)",
    )
    .eq("id", Number(id))
    .single();

  if (!room) notFound();
  const user = await getCurrentUser();
  const today = new Date().toISOString().slice(0, 10);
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

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-6">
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
        </div>
        <aside className="h-fit rounded-xl border border-zinc-200 p-5">
          <p>
            <span className="text-2xl font-bold">{formatPrice(room.price_per_night)}</span>
            <span className="text-zinc-600"> / night</span>
          </p>
          <p className="mt-1 text-sm text-zinc-600">Up to {room.capacity} guests</p>
          {room.is_active && (
            <BookingForm
              roomId={room.id}
              pricePerNight={Number(room.price_per_night)}
              capacity={room.capacity}
              today={today}
              loggedIn={!!user}
            />
          )}
        </aside>
      </div>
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
