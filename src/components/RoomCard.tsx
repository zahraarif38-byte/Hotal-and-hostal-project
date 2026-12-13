import Link from "next/link";
import { formatPrice } from "@/lib/rooms";
import { RoomPhoto } from "@/components/RoomPhoto";
import { Stars } from "@/components/Stars";

export type RoomCardData = {
  id: number;
  name: string;
  price_per_night: number;
  capacity: number;
  amenities: string[];
  photos: string[];
  properties: { name: string; city: string; type: string } | null;
};

export function RoomCard({ room, rating }: { room: RoomCardData; rating?: { average: number; count: number } }) {
  return (
    <Link
      href={`/rooms/${room.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 hover:border-zinc-400"
    >
      <RoomPhoto path={room.photos[0]} alt={room.name} className="aspect-[4/3] w-full" />
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          {room.properties?.type} · {room.properties?.city}
        </p>
        <p className="font-semibold group-hover:underline">{room.name}</p>
        <p className="text-sm text-zinc-600">{room.properties?.name}</p>
        {rating && (
          <p className="text-sm">
            <Stars rating={rating.average} /> {rating.average.toFixed(1)}{" "}
            <span className="text-zinc-500">({rating.count})</span>
          </p>
        )}
        <p className="mt-auto pt-2">
          <span className="font-semibold">{formatPrice(room.price_per_night)}</span>
          <span className="text-sm text-zinc-600"> / night · {room.capacity} guests</span>
        </p>
      </div>
    </Link>
  );
}
