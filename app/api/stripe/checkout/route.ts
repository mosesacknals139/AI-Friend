import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createCheckoutSession } from "@/server/stripe";
import { NextRequest, NextResponse } from "next/server";

/**
 * Simple in-memory rate limiter for checkout endpoint
 * Prevents abuse by limiting checkout session creation
 */
const checkoutAttempts = new Map<string, { count: number; resetAt: number }>();

function isCheckoutRateLimited(userId: string): boolean {
  const now = Date.now();
  const userAttempts = checkoutAttempts.get(userId);

  if (!userAttempts || now > userAttempts.resetAt) {
    // Reset or initialize
    checkoutAttempts.set(userId, {
      count: 1,
      resetAt: now + 60 * 60 * 1000, // 1 hour window
    });
    return false;
  }

  // Max 5 checkout attempts per hour
  if (userAttempts.count >= 5) {
    return true;
  }

  userAttempts.count++;
  return false;
}

/**
 * Structured logging for checkout
 */
function logCheckout(level: "info" | "error", message: string, metadata?: Record<string, unknown>) {
  const timestamp = new Date().toISOString();
  const prefix = level === "error" ? "[Checkout:ERROR]" : "[Checkout]";

  if (level === "error") {
    console.error(`${prefix} ${message}`, metadata || "");
  } else {
    console.log(`${prefix} ${message}`, metadata ? JSON.stringify(metadata) : "");
  }
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.email) {
      logCheckout("error", "Unauthorized checkout attempt", {
        hasUser: !!user,
        hasEmail: !!user?.email,
      });
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    logCheckout("info", "Checkout request received", {
      userId: user.id,
      email: user.email,
    });

    // Rate limiting
    if (isCheckoutRateLimited(user.id)) {
      logCheckout("error", "Checkout rate limit exceeded", {
        userId: user.id,
      });
      return NextResponse.json(
        { error: "Too many checkout attempts. Please try again later." },
        { status: 429 }
      );
    }

    // Check if user already has active subscription
    const { data: existingSub } = await supabase
      .from("subscriptions")
      .select("plan, status")
      .eq("user_id", user.id)
      .single();

    if (existingSub?.plan === "pro" && existingSub?.status === "active") {
      logCheckout("info", "User already has active subscription", {
        userId: user.id,
        plan: existingSub.plan,
      });
      return NextResponse.json(
        { error: "You already have an active subscription" },
        { status: 400 }
      );
    }

    // Create checkout session
    const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const url = await createCheckoutSession(
      user.id,
      user.email,
      `${base}/billing?success=1`,
      `${base}/billing?cancel=1`
    );

    if (!url) {
      logCheckout("error", "Failed to create checkout session", {
        userId: user.id,
      });
      return NextResponse.json(
        { error: "Failed to create checkout session. Please try again." },
        { status: 500 }
      );
    }

    const processingTime = Date.now() - startTime;
    logCheckout("info", "Checkout session created successfully", {
      userId: user.id,
      processingTimeMs: processingTime,
    });

    return NextResponse.json({ url });
  } catch (error) {
    const processingTime = Date.now() - startTime;
    logCheckout("error", "Checkout endpoint error", {
      error: error instanceof Error ? error.message : String(error),
      processingTimeMs: processingTime,
    });

    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
