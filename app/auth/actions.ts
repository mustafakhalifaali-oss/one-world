"use server";
import { createClient } from "../lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
export async function signInAction(data: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: String(data.get("email") || "").trim(), password: String(data.get("password") || "") });
  if (error) redirect("/account?error=signin");
  revalidatePath("/", "layout"); redirect("/account");
}
export async function signUpAction(data: FormData) {
  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { error } = await supabase.auth.signUp({
    email: String(data.get("email") || "").trim(), password: String(data.get("password") || ""),
    options: { emailRedirectTo: origin + "/auth/callback", data: { display_name: String(data.get("display_name") || "").trim() } }
  });
  if (error) redirect("/account?error=signup");
  redirect("/account?message=confirm-email");
}
export async function signOutAction() {
  const supabase = await createClient(); await supabase.auth.signOut(); revalidatePath("/", "layout"); redirect("/");
}
