"use server";
// Making a booking. The database's no_double_booking rule (001_schema.sql)
// is the final guard: even two guests clicking at the same moment can't both win.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayInPakistan } from "@/lib/dates";

export type BookingState = { error?: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function createBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const user = await requireUser();
  if (user.role !== "guest") {
    return { error: "Only guest accounts can book rooms. Log in as a guest to book." };
  }

  const roomId = Number(formData.get("room_id"));
  const checkIn = String(formData.get("check_in") ?? "");
  const checkOut = String(formData.get("check_out") ?? "");
  const guests = Number(formData.get("guests") || 1);

  if (!DATE.test(checkIn) || !DATE.test(checkOut)) return { error: "Please choose both dates." };
  const today = todayInPakistan();
  if (checkIn < today) return { error: "Check-in can't be in the past." };
  if (checkOut <= checkIn) return { error: "Check-out must be after check-in." };

  const supabase = await createClient();
  const { data: room } = await supabase
    .from("rooms")
    .select("id, capacity, is_active")
    .eq("id", roomId)
    .single();

  if (!room || !room.is_active) return { error: "This room is not available for booking." };
  if (guests < 1 || guests > room.capacity) {
    return { error: `This room takes up to ${room.capacity} guests.` };
  }

  // The price is worked out by the database, so we don't send it.
  const { data: booking, error } = await supabase
    .from("bookings")
    .insert({ room_id: roomId, guest_id: user.id, check_in: checkIn, check_out: checkOut, guests })
    .select("id")
    .single();

  if (error) {
    // 23P01 = the no_double_booking rule said no.
    if (error.code === "23P01") {
      return { error: "Sorry, this room is already booked for some of those dates. Try other dates." };
    }
    return { error: error.message };
  }

  revalidatePath(`/rooms/${roomId}`);
  revalidatePath("/bookings");
  redirect(`/bookings?new=${booking.id}`);
}

// Cancel a booking. The database function cancel_booking() checks it's the
// guest's own booking, applies the property's refund rules and saves the refund.
export async function cancelBooking(bookingId: number): Promise<{ error?: string; refund?: number }> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_booking", { p_booking_id: bookingId });

  if (error) return { error: error.message };

  revalidatePath("/bookings");
  revalidatePath("/rooms", "layout");
  return { refund: Number(data) };
}

// Write a review. The database only allows it for the guest's own stay,
// after check-out, and once per booking (see 001_schema.sql).
export async function createReview(_prev: BookingState, formData: FormData): Promise<BookingState> {
  await requireUser();
  const bookingId = Number(formData.get("booking_id"));
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 1000);

  if (!(rating >= 1 && rating <= 5)) return { error: "Please choose 1 to 5 stars." };

  const supabase = await createClient();
  const { error } = await supabase.from("reviews").insert({ booking_id: bookingId, rating, comment });

  if (error) {
    if (error.code === "23505") return { error: "You have already reviewed this stay." };
    if (error.code === "42501") return { error: "You can review a stay only after checking out." };
    return { error: error.message };
  }

  revalidatePath("/bookings");
  revalidatePath("/rooms", "layout");
  return {};
}
