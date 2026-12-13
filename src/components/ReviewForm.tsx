"use client";
// Rate a finished stay: pick 1-5 stars and write a comment.
import { useActionState, useState } from "react";
import { createReview } from "@/app/bookings/actions";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function ReviewForm({ bookingId }: { bookingId: number }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [state, formAction, pending] = useActionState(createReview, {});

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-fit text-sm font-medium text-zinc-900 underline">
        ★ Write a review
      </button>
    );
  }

  const shown = hover || rating;

  return (
    <form action={formAction} className="mt-2 flex flex-col gap-2 rounded-lg bg-zinc-50 p-3">
      <input type="hidden" name="booking_id" value={bookingId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex items-center gap-2">
        <div className="flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-pressed={rating === n}
              className={`text-2xl leading-none ${n <= shown ? "text-amber-500" : "text-zinc-300"}`}
            >
              ★
            </button>
          ))}
        </div>
        <span className="text-sm text-zinc-600">{LABELS[shown]}</span>
      </div>
      <textarea
        name="comment"
        rows={3}
        maxLength={1000}
        placeholder="How was your stay?"
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
      />
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-3">
        <button
          disabled={pending || rating === 0}
          className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
        >
          {pending ? "Posting..." : "Post review"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-zinc-600 hover:underline">
          Cancel
        </button>
      </div>
    </form>
  );
}
