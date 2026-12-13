import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My properties · StayEasy" };

async function PropertyList() {
  const owner = await requireUser(["owner"]);
  const supabase = await createClient();
  const { data: properties } = await supabase
    .from("properties")
    .select("id, name, type, city, rooms(count)")
    .eq("owner_id", owner.id)
    .order("created_at", { ascending: false });

  if (!properties?.length) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-zinc-600">
        You haven&apos;t added a hotel or hostel yet.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {properties.map((p) => (
        <li key={p.id}>
          <Link
            href={`/owner/properties/${p.id}`}
            className="flex items-center justify-between rounded-xl border border-zinc-200 p-5 hover:border-zinc-400"
          >
            <div>
              <p className="font-semibold">{p.name}</p>
              <p className="text-sm capitalize text-zinc-600">
                {p.type} · {p.city}
              </p>
            </div>
            <span className="text-sm text-zinc-600">
              {(p.rooms as unknown as { count: number }[])[0]?.count ?? 0} rooms →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function OwnerPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">My properties</h1>
        <Link
          href="/owner/properties/new"
          className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700"
        >
          + Add property
        </Link>
      </div>
      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <PropertyList />
      </Suspense>
    </main>
  );
}
