// Who is logged in, and what role they have.
// Use getCurrentUser() to check, or requireUser() on pages that need a login.
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "guest" | "owner" | "admin";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};

// cache() means this runs once per page load, however many components call it.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name ?? "",
    role: (profile?.role ?? "guest") as Role,
  };
});

// For pages only some people may open.
//   requireUser()          -> anyone logged in
//   requireUser(["owner"]) -> only owners (others go to the home page)
export async function requireUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}
