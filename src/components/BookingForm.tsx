"use client";
// The booking box on a room's page: pick dates and guests, see the total, book.
import Link from "next/link";
import { useActionState } from "react";
import { createBooking } from "@/app/bookings/actions";
import { formatPrice } from "@/lib/rooms";

const input =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none";

function nightsBetween(from: string, to: string) {
  if (!from || !to) return 0;
  const n = (Date.parse(to) - Date.parse(from)) / 86_400_000;
  return n > 0 ? n : 0;
}

export function BookingForm({
  roomId,
  pricePerNight,
  capacity,
  today,
  loggedIn,
  checkIn,
  checkOut,
  onDatesChange,
}: {
  roomId: number;
  pricePerNight: number;
  capacity: number;
  today: string;
  loggedIn: boolean;
  checkIn: string;
  checkOut: string;
  onDatesChange: (checkIn: string, checkOut: string) => void;
}) {
  const [state, formAction, pending] = useActionState(createBooking, {});
  const nights = nightsBetween(checkIn, checkOut);

  if (!loggedIn) {
    return (
      <Link
        href="/login"
        className="mt-4 block rounded-lg bg-zinc-900 px-4 py-2 text-center font-medium text-white hover:bg-zinc-700"
      >
        Log in to book
      </Link>
    );
  }

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="room_id" value={roomId} />
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium uppercase text-zinc-500">Check-in</span>
          <input
            type="date"
            name="check_in"
            required
            min={today}
            value={checkIn}
            onChange={(e) => onDatesChange(e.target.value, checkOut > e.target.value ? checkOut : "")}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium uppercase text-zinc-500">Check-out</span>
          <input
            type="date"
            name="check_out"
            required
            min={checkIn || today}
            value={checkOut}
            onChange={(e) => onDatesChange(checkIn, e.target.value)}
            className={input}
          />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium uppercase text-zinc-500">Guests</span>
        <input type="number" name="guests" min={1} max={capacity} defaultValue={1} className={input} />
      </label>

      {nights > 0 && (
        <div className="flex justify-between border-t border-zinc-200 pt-3 text-sm">
          <span>
            {formatPrice(pricePerNight)} × {nights} night{nights > 1 ? "s" : ""}
          </span>
          <span className="font-semibold">{formatPrice(pricePerNight * nights)}</span>
        </div>
      )}

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
      >
        {pending ? "Booking..." : "Book now"}
      </button>
    </form>
  );
}
