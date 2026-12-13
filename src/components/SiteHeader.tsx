// The bar at the top of every page.
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { logOut } from "@/app/auth/actions";

// Shows "Log in / Sign up", or the user's name, role and a log-out button.
async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-4">
        <Link href="/login" className="hover:underline">
          Log in
        </Link>
        <Link
          href="/signup"
          className="rounded-lg bg-zinc-900 px-3 py-1.5 text-white hover:bg-zinc-700"
        >
          Sign up
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      {user.role === "admin" && (
        <Link href="/admin" className="hover:underline">
          Admin dashboard
        </Link>
      )}
      {user.role === "guest" && (
        <Link href="/bookings" className="hover:underline">
          My bookings
        </Link>
      )}
      {user.role === "owner" && (
        <>
          <Link href="/owner/bookings" className="hover:underline">
            Bookings
          </Link>
          <Link href="/owner" className="hover:underline">
            My properties
          </Link>
        </>
      )}
      <Link href="/account" className="hover:underline">
        {user.fullName || user.email}
        <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-700">
          {user.role}
        </span>
      </Link>
      <form action={logOut}>
        <button className="text-zinc-600 hover:text-zinc-900 hover:underline">Log out</button>
      </form>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-lg font-bold">
            StayEasy
          </Link>
          <Link href="/rooms" className="hover:underline">
            Rooms
          </Link>
        </div>
        <Suspense fallback={<div className="h-8" />}>
          <UserMenu />
        </Suspense>
      </nav>
    </header>
  );
}
