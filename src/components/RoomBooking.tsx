"use client";
// The lower part of a room's page: details and calendar on the left,
// booking box on the right. Both share the chosen dates.
import { useMemo, useState } from "react";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { BookingForm } from "@/components/BookingForm";
import { busyNightsOf } from "@/lib/dates";
import { formatPrice } from "@/lib/rooms";

export function RoomBooking({
  details,
  bookings,
  roomId,
  pricePerNight,
  capacity,
  isActive,
  today,
  loggedIn,
}: {
  details: React.ReactNode;
  bookings: { check_in: string; check_out: string }[];
  roomId: number;
  pricePerNight: number;
  capacity: number;
  isActive: boolean;
  today: string;
  loggedIn: boolean;
}) {
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const busyNights = useMemo(() => busyNightsOf(bookings), [bookings]);

  function setDates(from: string, to: string) {
    setCheckIn(from);
    setCheckOut(to);
  }

  return (
    <div className="mt-8 grid gap-8 md:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-6">
        {details}
        <section>
          <h2 className="mb-2 text-lg font-semibold">Availability</h2>
          <AvailabilityCalendar
            busyNights={busyNights}
            today={today}
            checkIn={checkIn}
            checkOut={checkOut}
            onChange={setDates}
          />
        </section>
      </div>
      <aside className="h-fit rounded-xl border border-zinc-200 p-5 md:sticky md:top-6">
        <p>
          <span className="text-2xl font-bold">{formatPrice(pricePerNight)}</span>
          <span className="text-zinc-600"> / night</span>
        </p>
        <p className="mt-1 text-sm text-zinc-600">Up to {capacity} guests</p>
        {isActive && (
          <BookingForm
            roomId={roomId}
            pricePerNight={pricePerNight}
            capacity={capacity}
            today={today}
            loggedIn={loggedIn}
            checkIn={checkIn}
            checkOut={checkOut}
            onDatesChange={setDates}
          />
        )}
      </aside>
    </div>
  );
}
