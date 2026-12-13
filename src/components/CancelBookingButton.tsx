"use client";
// "Cancel booking" with a second step that shows the refund before confirming.
import { useState, useTransition } from "react";
import { cancelBooking } from "@/app/bookings/actions";
import { formatPrice } from "@/lib/rooms";

export function CancelBookingButton({
  bookingId,
  refundAmount,
  refundPercent,
}: {
  bookingId: number;
  refundAmount: number;
  refundPercent: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button onClick={() => setConfirming(true)} className="w-fit text-sm text-red-700 hover:underline">
        Cancel booking
      </button>
    );
  }

  return (
    <div className="mt-2 rounded-lg bg-red-50 p-3 text-sm">
      <p className="text-red-900">
        {refundPercent > 0 ? (
          <>
            You will get back <strong>{formatPrice(refundAmount)}</strong> ({refundPercent}%).
          </>
        ) : (
          <>It&apos;s too close to check-in: you will get <strong>no refund</strong>.</>
        )}{" "}
        Cancel this booking?
      </p>
      {error && <p className="mt-1 text-red-700">{error}</p>}
      <div className="mt-2 flex gap-3">
        <button
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await cancelBooking(bookingId);
              if (result.error) setError(result.error);
            })
          }
          className="rounded-lg bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800 disabled:opacity-50"
        >
          {pending ? "Cancelling..." : "Yes, cancel"}
        </button>
        <button
          disabled={pending}
          onClick={() => setConfirming(false)}
          className="rounded-lg px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Keep booking
        </button>
      </div>
    </div>
  );
}
