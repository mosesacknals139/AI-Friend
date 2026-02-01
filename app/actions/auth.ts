"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ensureUserRow, ensureSubscriptionRow } from "@/server/subscription";

export async function signInWithEmail(email: string, password: string) {
  const supabase = await createServerSupabaseClient();
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.email) {
      // Safe background ops - don't block login
      ensureUserRow(user.id, user.email).catch(console.error);
      ensureSubscriptionRow(user.id).catch(console.error);
    }
    return { error: null };
  } catch (e) {
    return { error: "Connection failed. Please try again." };
  }
}

export async function signUpWithEmail(email: string, password: string) {
  const supabase = await createServerSupabaseClient();
  try {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.email) {
      // Safe background ops
      ensureUserRow(user.id, user.email).catch(console.error);
      ensureSubscriptionRow(user.id).catch(console.error);
    }
    return { error: null };
  } catch (e) {
    return { error: "Connection failed. Please try again." };
  }
}

export async function signOut() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
}
