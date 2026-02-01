import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createCustomerPortalSession } from "@/server/stripe";
import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/stripe/portal
 * Creates a Stripe Customer Portal session for subscription management
 * 
 * Allows users to:
 * - Cancel subscription
 * - Update payment method
 * - View billing history
 * - Download invoices
 */
export async function POST(req: NextRequest) {
    try {
        const supabase = await createServerSupabaseClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get user's subscription to find Stripe customer ID
        const { data: subscription } = await supabase
            .from("subscriptions")
            .select("stripe_customer_id, plan")
            .eq("user_id", user.id)
            .single();

        if (!subscription?.stripe_customer_id) {
            return NextResponse.json(
                { error: "No active subscription found" },
                { status: 404 }
            );
        }

        if (subscription.plan === "free") {
            return NextResponse.json(
                { error: "Free plan users cannot access portal" },
                { status: 403 }
            );
        }

        // Create portal session
        const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
        const returnUrl = `${base}/billing`;

        const portalUrl = await createCustomerPortalSession(
            subscription.stripe_customer_id,
            returnUrl
        );

        return NextResponse.json({ url: portalUrl });
    } catch (error) {
        console.error("[Portal API] Error:", error);
        return NextResponse.json(
            { error: "Failed to create portal session" },
            { status: 500 }
        );
    }
}
