import { NextResponse } from "next/server";

// Memory evaluation disabled during provider switch
export async function POST() {
  return NextResponse.json({ ok: true });
}
