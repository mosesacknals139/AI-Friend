import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getSubscriptionDetails } from "@/server/subscription";
import { NextResponse } from "next/server";

/**
 * GET /api/subscription
 * Returns full subscription details for the authenticated user
 * Including renewal dates and cancellation status
 */
export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const details = await getSubscriptionDetails(user.id);
  return NextResponse.json(details);
}
