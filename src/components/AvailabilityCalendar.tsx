"use client";
// Month calendar on a room's page.
// Booked nights are crossed out. Click once for check-in, again for check-out.
import { useState } from "react";
import { nightsOf } from "@/lib/dates";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthLabel(year: number, month: number) {
  return new Date(Date.UTC(year, month, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// All the days to draw for one month, with blanks before the 1st so Monday is first.
function monthDays(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const blanks = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const days: (string | null)[] = Array(blanks).fill(null);
  for (let d = 1; d <= count; d++) {
    days.push(new Date(Date.UTC(year, month, d)).toISOString().slice(0, 10));
  }
  return days;
}

export function AvailabilityCalendar({
  busyNights,
  today,
  checkIn,
  checkOut,
  onChange,
}: {
  busyNights: Set<string>;
  today: string;
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
}) {
  const [year0, month0] = today.split("-").map(Number);
  const [offset, setOffset] = useState(0); // months after the current one
  const year = year0 + Math.floor((month0 - 1 + offset) / 12);
  const month = (month0 - 1 + offset) % 12;

  // Can the guest stay every night from checkIn up to day?
  const rangeFree = (from: string, to: string) => nightsOf(from, to).every((n) => !busyNights.has(n));
  const choosingCheckOut = !!checkIn && !checkOut;

  function canClick(day: string) {
    if (day < today) return false;
    if (choosingCheckOut && day > checkIn && rangeFree(checkIn, day)) return true; // valid check-out
    return !busyNights.has(day); // valid check-in
  }

  function pick(day: string) {
    if (choosingCheckOut && day > checkIn && rangeFree(checkIn, day)) {
      onChange(checkIn, day);
    } else if (!busyNights.has(day)) {
      onChange(day, "");
    }
  }

  return (
    <div className="max-w-sm rounded-xl border border-zinc-200 p-4">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOffset((o) => o - 1)}
          disabled={offset === 0}
          aria-label="Previous month"
          className="rounded-lg px-3 py-1 hover:bg-zinc-100 disabled:opacity-30"
        >
          ←
        </button>
        <p className="font-semibold">{monthLabel(year, month)}</p>
        <button
          type="button"
          onClick={() => setOffset((o) => o + 1)}
          disabled={offset >= 11}
          aria-label="Next month"
          className="rounded-lg px-3 py-1 hover:bg-zinc-100 disabled:opacity-30"
        >
          →
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {WEEKDAYS.map((w) => (
          <div key={w} className="pb-1 text-xs font-medium text-zinc-500">
            {w}
          </div>
        ))}
        {monthDays(year, month).map((day, i) => {
          if (!day) return <div key={`blank-${i}`} />;

          const past = day < today;
          const busy = busyNights.has(day);
          const isEnd = day === checkIn || day === checkOut;
          const inRange = checkIn && checkOut && day > checkIn && day < checkOut;
          const clickable = canClick(day);

          let style = "text-zinc-900 hover:bg-zinc-100";
          if (past) style = "text-zinc-300";
          else if (busy) style = "bg-red-50 text-red-400 line-through";
          if (inRange) style = "bg-zinc-200 text-zinc-900";
          if (isEnd) style = "bg-zinc-900 text-white";

          return (
            <button
              key={day}
              type="button"
              disabled={!clickable}
              onClick={() => pick(day)}
              aria-label={`${day}${busy ? " (booked)" : ""}`}
              aria-pressed={isEnd || !!inRange}
              className={`aspect-square rounded-lg ${style} ${clickable ? "cursor-pointer" : "cursor-default"}`}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-zinc-600">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded border border-zinc-300" /> Available
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-red-100" /> Booked
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-zinc-900" /> Your dates
        </span>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        {choosingCheckOut
          ? "Now click your check-out day."
          : "Click a day to choose check-in. Check-out day can be the day someone else arrives."}
      </p>
    </div>
  );
}
