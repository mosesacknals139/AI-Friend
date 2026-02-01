"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function updateProfile(formData: FormData) {
  const tone = (formData.get("tone") as string) ?? "";
  const displayName = (formData.get("display_name") as string) ?? "";
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };
  const { error } = await supabase
    .from("user_profile")
    .upsert({ user_id: user.id, tone, display_name: displayName }, { onConflict: "user_id" });
  if (error) return { error: error.message };
  return { error: null };
}
