"use client";
// "Check in" / "Check out" button on the owner's bookings page.
import { useState, useTransition } from "react";
import { setBookingStatus } from "@/app/owner/actions";

export function StatusButton({
  bookingId,
  next,
}: {
  bookingId: number;
  next: "checked_in" | "checked_out";
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const label = next === "checked_in" ? "Check in" : "Check out";

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await setBookingStatus(bookingId, next);
            setError(result.error ?? "");
          })
        }
        className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
      >
        {pending ? "Saving..." : label}
      </button>
      {error && <p className="max-w-48 text-right text-xs text-red-700">{error}</p>}
    </div>
  );
}
