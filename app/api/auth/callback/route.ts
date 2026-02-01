import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ensureUserRow, ensureSubscriptionRow } from "@/server/subscription";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/chat";

  if (code) {
    try {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user?.email) {
          await ensureUserRow(user.id, user.email);
          await ensureSubscriptionRow(user.id);
        }
        return NextResponse.redirect(`${origin}${next}`);
      }
    } catch (e) {
      console.error("Callback failed:", e);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
