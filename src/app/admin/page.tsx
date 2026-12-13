import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser, type Role } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/rooms";
import { Stars } from "@/components/Stars";
import { TIME_ZONE } from "@/lib/dates";
import { DeleteReviewButton, RoleSelect, RoomVisibilityButton } from "@/components/AdminControls";

export const metadata: Metadata = { title: "Admin dashboard · StayEasy" };

type Booking = {
  id: number;
  check_in: string;
  check_out: string;
  total_price: number;
  refund_amount: number | null;
  status: "confirmed" | "checked_in" | "checked_out" | "cancelled";
  created_at: string;
  profiles: { full_name: string } | null;
  rooms: { name: string } | null;
};

const statusStyle: Record<Booking["status"], string> = {
  confirmed: "bg-green-100 text-green-800",
  checked_in: "bg-blue-100 text-blue-800",
  checked_out: "bg-zinc-100 text-zinc-700",
  cancelled: "bg-red-100 text-red-700",
};

// Plain dates ("2026-12-20") are shown as stored; moments in time in Pakistan time.
function shortDate(d: string) {
  const plain = d.length === 10;
  return new Date(plain ? d + "T00:00:00Z" : d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: plain ? "UTC" : TIME_ZONE,
  });
}

function Stat({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-4">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {detail && <p className="mt-1 text-xs text-zinc-500">{detail}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-xl border border-zinc-200">{children}</div>
    </section>
  );
}

const th = "px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-zinc-500";
const td = "px-4 py-3 align-top";

async function Dashboard() {
  const me = await requireUser(["admin"]);
  const supabase = await createClient();

  const [users, properties, rooms, bookings, reviews] = await Promise.all([
    supabase.rpc("admin_list_users"),
    supabase.from("properties").select("id"),
    supabase
      .from("rooms")
      .select("id, name, price_per_night, is_active, properties(name, city)")
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select("id, check_in, check_out, total_price, refund_amount, status, created_at, profiles(full_name), rooms(name)")
      .order("created_at", { ascending: false })
      .returns<Booking[]>(),
    supabase
      .from("room_reviews")
      .select("id, room_id, rating, comment, created_at, guest_first_name")
      .order("created_at", { ascending: false }),
  ]);

  const userList = (users.data ?? []) as {
    id: string;
    email: string;
    full_name: string;
    role: Role;
    created_at: string;
  }[];
  const roomList = (rooms.data ?? []) as unknown as {
    id: number;
    name: string;
    price_per_night: number;
    is_active: boolean;
    properties: { name: string; city: string } | null;
  }[];
  const bookingList = bookings.data ?? [];
  const reviewList = reviews.data ?? [];

  const countRole = (r: Role) => userList.filter((u) => u.role === r).length;
  const countStatus = (s: Booking["status"]) => bookingList.filter((b) => b.status === s).length;
  // Money kept: full price of stays that weren't cancelled, plus what wasn't refunded on cancellations.
  const revenue = bookingList.reduce(
    (sum, b) =>
      sum + (b.status === "cancelled" ? Number(b.total_price) - Number(b.refund_amount ?? 0) : Number(b.total_price)),
    0,
  );
  const refunds = bookingList.reduce((sum, b) => sum + Number(b.refund_amount ?? 0), 0);
  const avgRating = reviewList.length
    ? reviewList.reduce((s, r) => s + r.rating, 0) / reviewList.length
    : 0;
  const roomName = new Map(roomList.map((r) => [r.id, r.name]));

  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat
          label="Users"
          value={userList.length}
          detail={`${countRole("guest")} guests · ${countRole("owner")} owners · ${countRole("admin")} admins`}
        />
        <Stat
          label="Properties and rooms"
          value={`${properties.data?.length ?? 0} / ${roomList.length}`}
          detail={`${roomList.filter((r) => !r.is_active).length} rooms hidden`}
        />
        <Stat
          label="Bookings"
          value={bookingList.length}
          detail={`${countStatus("confirmed")} upcoming · ${countStatus("checked_in")} staying · ${countStatus("checked_out")} finished · ${countStatus("cancelled")} cancelled`}
        />
        <Stat label="Revenue" value={formatPrice(revenue)} detail={`Refunds paid: ${formatPrice(refunds)}`} />
      </div>

      <Section title={`Users (${userList.length})`}>
        <table className="w-full text-sm">
          <thead className="bg-zinc-50">
            <tr>
              <th className={th}>Name</th>
              <th className={th}>Email</th>
              <th className={th}>Joined</th>
              <th className={th}>Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {userList.map((u) => (
              <tr key={u.id}>
                <td className={`${td} font-medium`}>
                  {u.full_name || "-"}
                  {u.id === me.id && <span className="ml-1 text-xs text-zinc-500">(you)</span>}
                </td>
                <td className={td}>{u.email}</td>
                <td className={td}>{shortDate(u.created_at)}</td>
                <td className={td}>
                  <RoleSelect userId={u.id} role={u.role} isMe={u.id === me.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title={`Rooms (${roomList.length})`}>
        <table className="w-full text-sm">
          <thead className="bg-zinc-50">
            <tr>
              <th className={th}>Room</th>
              <th className={th}>Property</th>
              <th className={th}>Price</th>
              <th className={th}>Status</th>
              <th className={th}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {roomList.map((r) => (
              <tr key={r.id}>
                <td className={td}>
                  <Link href={`/rooms/${r.id}`} className="font-medium hover:underline">
                    {r.name}
                  </Link>
                </td>
                <td className={td}>
                  {r.properties?.name} · {r.properties?.city}
                </td>
                <td className={td}>{formatPrice(r.price_per_night)}</td>
                <td className={td}>
                  {r.is_active ? (
                    <span className="text-green-700">Visible</span>
                  ) : (
                    <span className="text-amber-700">Hidden</span>
                  )}
                </td>
                <td className={`${td} text-right`}>
                  <RoomVisibilityButton roomId={r.id} active={r.is_active} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title={`Bookings (${bookingList.length})`}>
        <table className="w-full text-sm">
          <thead className="bg-zinc-50">
            <tr>
              <th className={th}>#</th>
              <th className={th}>Guest</th>
              <th className={th}>Room</th>
              <th className={th}>Dates</th>
              <th className={th}>Total</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {bookingList.slice(0, 20).map((b) => (
              <tr key={b.id}>
                <td className={`${td} text-zinc-500`}>{b.id}</td>
                <td className={td}>{b.profiles?.full_name || "-"}</td>
                <td className={td}>{b.rooms?.name}</td>
                <td className={td}>
                  {shortDate(b.check_in)} → {shortDate(b.check_out)}
                </td>
                <td className={td}>
                  {formatPrice(b.total_price)}
                  {b.status === "cancelled" && (
                    <span className="block text-xs text-zinc-500">
                      refunded {formatPrice(b.refund_amount ?? 0)}
                    </span>
                  )}
                </td>
                <td className={td}>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyle[b.status]}`}>
                    {b.status.replace("_", " ")}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {bookingList.length > 20 && (
          <p className="px-4 py-2 text-xs text-zinc-500">Showing the 20 newest bookings.</p>
        )}
      </Section>

      <Section title={`Reviews (${reviewList.length})${reviewList.length ? ` · average ${avgRating.toFixed(1)}` : ""}`}>
        {reviewList.length === 0 ? (
          <p className="p-4 text-sm text-zinc-500">No reviews yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {reviewList.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 p-4 text-sm">
                <div>
                  <p>
                    <Stars rating={r.rating} /> <span className="font-medium">{r.guest_first_name}</span>{" "}
                    <span className="text-zinc-500">
                      on {roomName.get(r.room_id) ?? "a room"} · {shortDate(r.created_at)}
                    </span>
                  </p>
                  {r.comment && <p className="mt-1 text-zinc-700">{r.comment}</p>}
                </div>
                <DeleteReviewButton reviewId={r.id} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="mb-6 text-3xl font-bold">Admin dashboard</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <Dashboard />
      </Suspense>
    </main>
  );
}
