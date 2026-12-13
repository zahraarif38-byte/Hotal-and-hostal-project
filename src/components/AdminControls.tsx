"use client";
// Small interactive pieces of the admin dashboard.
import { useState, useTransition } from "react";
import { deleteReview, setRoomVisible, setUserRole } from "@/app/admin/actions";
import type { Role } from "@/lib/auth";

function useAction() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<{ error?: string }>) =>
    startTransition(async () => setError((await fn()).error ?? ""));
  return { error, pending, run };
}

export function RoleSelect({ userId, role, isMe }: { userId: string; role: Role; isMe: boolean }) {
  const { error, pending, run } = useAction();
  return (
    <div className="flex flex-col gap-1">
      <select
        defaultValue={role}
        disabled={pending || isMe}
        title={isMe ? "You can't change your own role" : undefined}
        onChange={(e) => run(() => setUserRole(userId, e.target.value as Role))}
        className="rounded-lg border border-zinc-300 px-2 py-1 text-sm disabled:opacity-60"
        aria-label="Role"
      >
        <option value="guest">Guest</option>
        <option value="owner">Owner</option>
        <option value="admin">Admin</option>
      </select>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </div>
  );
}

export function RoomVisibilityButton({ roomId, active }: { roomId: number; active: boolean }) {
  const { error, pending, run } = useAction();
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        disabled={pending}
        onClick={() => run(() => setRoomVisible(roomId, !active))}
        className="text-sm text-zinc-700 underline hover:text-zinc-900 disabled:opacity-50"
      >
        {pending ? "Saving..." : active ? "Hide" : "Show"}
      </button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </div>
  );
}

export function DeleteReviewButton({ reviewId }: { reviewId: number }) {
  const { error, pending, run } = useAction();
  const [sure, setSure] = useState(false);
  return (
    <div className="flex flex-col items-end gap-1">
      {sure ? (
        <span className="flex gap-2 text-sm">
          <button
            disabled={pending}
            onClick={() => run(() => deleteReview(reviewId))}
            className="font-medium text-red-700 underline disabled:opacity-50"
          >
            {pending ? "Deleting..." : "Yes, delete"}
          </button>
          <button onClick={() => setSure(false)} className="text-zinc-600 underline">
            Keep
          </button>
        </span>
      ) : (
        <button onClick={() => setSure(true)} className="text-sm text-red-700 underline">
          Delete
        </button>
      )}
      {error && <span className="text-xs text-red-700">{error}</span>}
    </div>
  );
}
