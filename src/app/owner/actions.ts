"use server";
// Saving properties and rooms. The database security rules (001_schema.sql)
// also check that only the owner can change their own properties.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AMENITIES } from "@/lib/rooms";
import { DEFAULT_REFUND_RULES } from "@/lib/refunds";

export type FormState = { error?: string };

export async function createProperty(_prev: FormState, formData: FormData): Promise<FormState> {
  const owner = await requireUser(["owner"]);

  const name = String(formData.get("name") ?? "").trim();
  const type = formData.get("type") === "hostel" ? "hostel" : "hotel";
  const city = String(formData.get("city") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name) return { error: "Please enter a name." };
  if (!city) return { error: "Please enter a city." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .insert({ owner_id: owner.id, name, type, city, address, description })
    .select("id")
    .single();

  if (error) return { error: error.message };

  // Start every property with a standard refund policy; the owner can change it.
  await supabase
    .from("refund_rules")
    .insert(DEFAULT_REFUND_RULES.map((r) => ({ ...r, property_id: data.id })));

  revalidatePath("/owner");
  redirect(`/owner/properties/${data.id}`);
}

export async function createRoom(_prev: FormState, formData: FormData): Promise<FormState> {
  const owner = await requireUser(["owner"]);

  const propertyId = Number(formData.get("property_id"));
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(formData.get("price_per_night"));
  const capacity = Number(formData.get("capacity") || 1);
  // Only keep amenities from our list.
  const amenities = formData
    .getAll("amenities")
    .map(String)
    .filter((a) => (AMENITIES as readonly string[]).includes(a));
  // Photos were already uploaded by the browser; we get their storage paths.
  // Only accept paths inside this owner's own folder.
  const photos = (JSON.parse(String(formData.get("photo_paths") || "[]")) as string[]).filter(
    (p) => typeof p === "string" && p.startsWith(`${owner.id}/`),
  );

  if (!name) return { error: "Please enter a room name." };
  if (!(price > 0)) return { error: "Price per night must be more than 0." };
  if (!(capacity >= 1)) return { error: "Capacity must be at least 1." };

  const supabase = await createClient();
  const { error } = await supabase.from("rooms").insert({
    property_id: propertyId,
    name,
    description,
    price_per_night: price,
    capacity,
    amenities,
    photos,
  });

  if (error) return { error: error.message };

  revalidatePath(`/owner/properties/${propertyId}`);
  revalidatePath("/rooms");
  return {};
}

// Hide a room from guests, or show it again.
export async function setRoomActive(roomId: number, propertyId: number, active: boolean) {
  await requireUser(["owner", "admin"]);
  const supabase = await createClient();
  await supabase.from("rooms").update({ is_active: active }).eq("id", roomId);
  revalidatePath(`/owner/properties/${propertyId}`);
  revalidatePath("/rooms");
}

// Delete a room. If it already has bookings, the database refuses,
// so we hide it instead (booking history must be kept).
export async function deleteRoom(roomId: number, propertyId: number) {
  const owner = await requireUser(["owner", "admin"]);
  const supabase = await createClient();

  const { data: room } = await supabase.from("rooms").select("photos").eq("id", roomId).single();
  const { error } = await supabase.from("rooms").delete().eq("id", roomId);

  if (error) {
    await supabase.from("rooms").update({ is_active: false }).eq("id", roomId);
  } else if (room?.photos?.length) {
    await supabase.storage
      .from("room-photos")
      .remove(room.photos.filter((p: string) => p.startsWith(`${owner.id}/`)));
  }

  revalidatePath(`/owner/properties/${propertyId}`);
  revalidatePath("/rooms");
}

// ---------- Refund rules ----------

export async function addRefundRule(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser(["owner"]);
  const propertyId = Number(formData.get("property_id"));
  const days = Number(formData.get("days_before"));
  const percent = Number(formData.get("refund_percent"));

  if (!(days >= 0) || !Number.isInteger(days)) return { error: "Days must be a whole number, 0 or more." };
  if (!(percent >= 0 && percent <= 100)) return { error: "Refund must be between 0 and 100%." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("refund_rules")
    .insert({ property_id: propertyId, min_hours_before: days * 24, refund_percent: percent });

  if (error) {
    if (error.code === "23505") return { error: "There is already a rule for that many days. Delete it first." };
    return { error: error.message };
  }

  revalidatePath(`/owner/properties/${propertyId}`);
  return {};
}

export async function deleteRefundRule(ruleId: number, propertyId: number) {
  await requireUser(["owner"]);
  const supabase = await createClient();
  await supabase.from("refund_rules").delete().eq("id", ruleId);
  revalidatePath(`/owner/properties/${propertyId}`);
}

// ---------- Check-in and check-out ----------
// The database (004_check_in_out.sql) refuses wrong steps, e.g. checking in
// before the check-in date, and its message is shown to the owner.

export async function setBookingStatus(
  bookingId: number,
  status: "checked_in" | "checked_out",
): Promise<{ error?: string }> {
  await requireUser(["owner", "admin"]);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("bookings")
    .update({ status })
    .eq("id", bookingId)
    .select("id");

  if (error) return { error: error.message };
  if (!data?.length) return { error: "Booking not found, or it isn't at one of your properties." };

  revalidatePath("/owner/bookings");
  revalidatePath("/bookings");
  return {};
}
