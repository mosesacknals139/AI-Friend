import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("user_profile")
    .select("tone, preferences, display_name")
    .eq("user_id", user.id)
    .single();

  if (error && error.code !== "PGRST116") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data ?? { tone: null, preferences: {}, display_name: null });
}

export async function PATCH(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { tone, preferences, display_name } = body as {
    tone?: string;
    preferences?: Record<string, unknown>;
    display_name?: string;
  };

  const updates: Record<string, unknown> = {};
  if (tone !== undefined) updates.tone = tone;
  if (preferences !== undefined) updates.preferences = preferences;
  if (display_name !== undefined) updates.display_name = display_name;

  const { error } = await supabase
    .from("user_profile")
    .upsert({ user_id: user.id, ...updates }, { onConflict: "user_id" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
