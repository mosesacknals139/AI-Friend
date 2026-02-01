import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// Memory evaluation disabled during provider switch
export async function POST(req: NextRequest) {
  return NextResponse.json({ ok: true });
}
