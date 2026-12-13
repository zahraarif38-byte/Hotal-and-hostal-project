"use server";
// Admin actions. Each one checks the admin role here, and the database
// checks it again (006_admin.sql and the security rules in 001_schema.sql).
import { revalidatePath } from "next/cache";
import { requireUser, type Role } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function setUserRole(userId: string, role: Role): Promise<{ error?: string }> {
  await requireUser(["admin"]);
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_role", { p_user_id: userId, p_role: role });
  if (error) return { error: error.message };
  revalidatePath("/admin");
  return {};
}

export async function setRoomVisible(roomId: number, visible: boolean): Promise<{ error?: string }> {
  await requireUser(["admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("rooms").update({ is_active: visible }).eq("id", roomId);
  if (error) return { error: error.message };
  revalidatePath("/admin");
  revalidatePath("/rooms", "layout");
  return {};
}

export async function deleteReview(reviewId: number): Promise<{ error?: string }> {
  await requireUser(["admin"]);
  const supabase = await createClient();
  const { error, count } = await supabase.from("reviews").delete({ count: "exact" }).eq("id", reviewId);
  if (error) return { error: error.message };
  if (!count) return { error: "Review not found." };
  revalidatePath("/admin");
  revalidatePath("/rooms", "layout");
  return {};
}
