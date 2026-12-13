"use server";
// Sign up, log in and log out. These run on the server, never in the browser.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string };

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  // Only guest or owner can be chosen here. Admins are made by hand in the database.
  const role = formData.get("role") === "owner" ? "owner" : "guest";

  if (!fullName) return { error: "Please enter your name." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // Read by the database when it creates the profile (see 001_schema.sql).
    options: { data: { full_name: fullName, role } },
  });

  if (error) return { error: error.message };

  // If Supabase asks for email confirmation, there is no session yet.
  if (!data.session) {
    return { message: "Account created. Check your email to confirm it, then log in." };
  }

  redirect("/account");
}

export async function logIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return {
      error:
        error.code === "email_not_confirmed"
          ? "Please confirm your email first."
          : "Wrong email or password.",
    };
  }

  // Send each role to the page they use most.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();
  const home = { admin: "/admin", owner: "/owner", guest: "/rooms" } as const;
  redirect(home[(profile?.role ?? "guest") as keyof typeof home]);
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
