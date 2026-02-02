import { createServiceSupabaseClient } from "@/lib/supabase/server";

export async function getSubscription(userId: string): Promise<{
  plan: string;
  status: string;
  isPaid: boolean;
}> {
  try {
    const supabase = await createServiceSupabaseClient();
    const { data } = await supabase
      .from("subscriptions")
      .select("plan, status")
      .eq("user_id", userId)
      .single();
    const plan = data?.plan ?? "free";
    const status = data?.status ?? "active";
    const isPaid = plan !== "free" && status === "active";
    return { plan, status, isPaid };
  } catch (error) {
    console.error("Subscription check failed, defaulting to free:", error);
    return { plan: "free", status: "active", isPaid: false };
  }
}

export async function ensureUserRow(userId: string, email: string): Promise<void> {
  const supabase = await createServiceSupabaseClient();
  await supabase.from("users").upsert({ id: userId, email }, { onConflict: "id" });
}

export async function ensureSubscriptionRow(userId: string): Promise<void> {
  const supabase = await createServiceSupabaseClient();
  await supabase
    .from("subscriptions")
    .upsert({ user_id: userId, plan: "free", status: "active" }, { onConflict: "user_id" });
}

/**
 * Update subscription from Stripe data
 * Syncs subscription metadata (period_end, cancel_at, subscription_id)
 * 
 * @param userId - User ID
 * @param stripeSubscription - Stripe subscription object
 */
export async function updateSubscriptionFromStripe(
  userId: string,
  stripeSubscription: {
    id: string;
    current_period_end: number;
    cancel_at_period_end: boolean;
    status: string;
  }
): Promise<void> {
  const supabase = await createServiceSupabaseClient();
  await supabase
    .from("subscriptions")
    .update({
      stripe_subscription_id: stripeSubscription.id,
      current_period_end: new Date(stripeSubscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: stripeSubscription.cancel_at_period_end,
      status: stripeSubscription.status === "active" ? "active" : "canceled",
    })
    .eq("user_id", userId);
}

/**
 * Get full subscription details with dates and cancellation status
 * Used for displaying subscription info to users
 * 
 * @param userId - User ID
 * @returns Full subscription details
 */
export async function getSubscriptionDetails(userId: string): Promise<{
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan: string;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  isPaid: boolean;
}> {
  const defaults = {
    user_id: userId,
    stripe_customer_id: null as string | null,
    stripe_subscription_id: null as string | null,
    plan: "free",
    status: "active",
    current_period_end: null as string | null,
    cancel_at_period_end: false,
    isPaid: false,
  };
  try {
    const supabase = await createServiceSupabaseClient();
    const { data } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .single();

    const plan = data?.plan ?? "free";
    const status = data?.status ?? "active";
    const isPaid = plan !== "free" && status === "active";

    return {
      user_id: userId,
      stripe_customer_id: data?.stripe_customer_id ?? null,
      stripe_subscription_id: data?.stripe_subscription_id ?? null,
      plan,
      status,
      current_period_end: data?.current_period_end ?? null,
      cancel_at_period_end: data?.cancel_at_period_end ?? false,
      isPaid,
    };
  } catch (err) {
    console.error("[getSubscriptionDetails] Failed, using defaults:", err);
    return defaults;
  }
}
