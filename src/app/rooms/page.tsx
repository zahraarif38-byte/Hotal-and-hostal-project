import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { RoomCard, type RoomCardData } from "@/components/RoomCard";

export const metadata: Metadata = { title: "Rooms · StayEasy" };

async function RoomList() {
  const supabase = await createClient();
  const { data: rooms } = await supabase
    .from("rooms")
    .select("id, name, price_per_night, capacity, amenities, photos, properties(name, city, type)")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .returns<RoomCardData[]>();

  // Average rating per room, from the public reviews.
  const { data: reviews } = await supabase.from("room_reviews").select("room_id, rating");
  const ratings = new Map<number, { average: number; count: number }>();
  for (const r of reviews ?? []) {
    const cur = ratings.get(r.room_id) ?? { average: 0, count: 0 };
    ratings.set(r.room_id, {
      count: cur.count + 1,
      average: (cur.average * cur.count + r.rating) / (cur.count + 1),
    });
  }

  if (!rooms?.length) {
    return <p className="text-zinc-600">No rooms listed yet.</p>;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => (
        <RoomCard key={room.id} room={room} rating={ratings.get(room.id)} />
      ))}
    </div>
  );
}

export default function RoomsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">Rooms</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading rooms...</p>}>
        <RoomList />
      </Suspense>
    </main>
  );
}
