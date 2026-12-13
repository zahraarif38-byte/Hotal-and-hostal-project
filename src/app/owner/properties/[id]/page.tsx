import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/rooms";
import { RefundRuleForm, RoomForm } from "@/components/OwnerForms";
import { describeHours } from "@/lib/refunds";
import { RoomPhoto } from "@/components/RoomPhoto";
import { deleteRefundRule, deleteRoom, setRoomActive } from "@/app/owner/actions";

async function PropertyManager({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const owner = await requireUser(["owner"]);
  const supabase = await createClient();

  const { data: property } = await supabase
    .from("properties")
    .select("id, name, type, city, address, description, owner_id")
    .eq("id", Number(id))
    .single();

  if (!property || property.owner_id !== owner.id) notFound();

  const { data: rooms } = await supabase
    .from("rooms")
    .select("id, name, price_per_night, capacity, amenities, photos, is_active")
    .eq("property_id", property.id)
    .order("created_at");

  const { data: rules } = await supabase
    .from("refund_rules")
    .select("id, min_hours_before, refund_percent")
    .eq("property_id", property.id)
    .order("min_hours_before", { ascending: false });

  return (
    <>
      <Link href="/owner" className="text-sm text-zinc-600 hover:underline">
        ← My properties
      </Link>
      <h1 className="mt-2 text-3xl font-bold">{property.name}</h1>
      <p className="capitalize text-zinc-600">
        {property.type} · {property.city}
        {property.address && <span className="normal-case"> · {property.address}</span>}
      </p>
      {property.description && <p className="mt-3 text-zinc-700">{property.description}</p>}

      <h2 className="mb-3 mt-10 text-xl font-semibold">Rooms</h2>
      {!rooms?.length && <p className="text-zinc-600">No rooms yet. Add one below.</p>}
      <ul className="flex flex-col gap-3">
        {rooms?.map((room) => (
          <li key={room.id} className="flex gap-4 rounded-xl border border-zinc-200 p-3">
            <RoomPhoto path={room.photos[0]} alt={room.name} className="h-24 w-32 shrink-0 rounded-lg" />
            <div className="flex flex-1 flex-col gap-1">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/rooms/${room.id}`} className="font-semibold hover:underline">
                  {room.name}
                </Link>
                {!room.is_active && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                    Hidden from guests
                  </span>
                )}
              </div>
              <p className="text-sm text-zinc-600">
                {formatPrice(room.price_per_night)} / night · up to {room.capacity} guests ·{" "}
                {room.photos.length} photos
              </p>
              {room.amenities.length > 0 && (
                <p className="text-sm text-zinc-500">{room.amenities.join(", ")}</p>
              )}
              <div className="mt-1 flex gap-4 text-sm">
                <form action={setRoomActive.bind(null, room.id, property.id, !room.is_active)}>
                  <button className="text-zinc-700 hover:underline">
                    {room.is_active ? "Hide" : "Show to guests"}
                  </button>
                </form>
                <form action={deleteRoom.bind(null, room.id, property.id)}>
                  <button className="text-red-700 hover:underline">Delete</button>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <section className="mt-10 rounded-xl border border-zinc-200 p-6">
        <h2 className="mb-1 text-xl font-semibold">Cancellation policy</h2>
        <p className="mb-4 text-sm text-zinc-600">
          How much guests get back when they cancel. The best rule they still qualify for is used;
          if none applies, there is no refund.
        </p>
        {rules?.length ? (
          <ul className="mb-4 flex flex-col gap-2">
            {rules.map((r) => (
              <li key={r.id} className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-sm">
                <span>
                  Cancel {describeHours(r.min_hours_before)}: <strong>{r.refund_percent}% refund</strong>
                </span>
                <form action={deleteRefundRule.bind(null, r.id, property.id)}>
                  <button className="text-red-700 hover:underline">Delete</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-4 text-sm text-amber-800">No rules: guests get no refund if they cancel.</p>
        )}
        <RefundRuleForm propertyId={property.id} />
      </section>

      <section className="mt-10 rounded-xl border border-zinc-200 p-6">
        <h2 className="mb-4 text-xl font-semibold">Add a room</h2>
        <RoomForm propertyId={property.id} ownerId={owner.id} />
      </section>
    </>
  );
}

export default function PropertyPage({ params }: PageProps<"/owner/properties/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <PropertyManager params={params} />
      </Suspense>
    </main>
  );
}
