import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "My account · Hotel and Hostel Booking" };

const roleText = {
  guest: "You can search rooms and book them.",
  owner: "You can list your hotels and hostels and manage their bookings.",
  admin: "You can manage all users, properties and bookings.",
};

// Needs a login, so it loads after the page shell.
async function AccountDetails() {
  const user = await requireUser();

  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-xl border border-zinc-200 p-6">
      <dt className="text-zinc-500">Name</dt>
      <dd className="font-medium">{user.fullName || "-"}</dd>
      <dt className="text-zinc-500">Email</dt>
      <dd className="font-medium">{user.email}</dd>
      <dt className="text-zinc-500">Role</dt>
      <dd>
        <span className="rounded-full bg-zinc-900 px-3 py-1 text-sm font-medium capitalize text-white">
          {user.role}
        </span>
        <p className="mt-2 text-sm text-zinc-600">{roleText[user.role]}</p>
      </dd>
    </dl>
  );
}

export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-16">
      <h1 className="mb-6 text-3xl font-bold">My account</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <AccountDetails />
      </Suspense>
    </main>
  );
}
