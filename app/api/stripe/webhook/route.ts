import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { constructWebhookEvent } from "@/server/stripe";
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

/**
 * Structured logging helper for webhooks
 */
function logWebhook(level: "info" | "error", message: string, metadata?: Record<string, unknown>) {
  const timestamp = new Date().toISOString();
  const log = {
    timestamp,
    level,
    service: "webhook",
    message,
    ...metadata,
  };

  if (level === "error") {
    console.error(`[Webhook] ${message}`, metadata || "");
  } else {
    console.log(`[Webhook] ${message}`, metadata ? JSON.stringify(metadata) : "");
  }
}

/**
 * Check if webhook event has already been processed (idempotency)
 * Uses Supabase to track processed events
 */
async function isEventProcessed(eventId: string): Promise<boolean> {
  try {
    const supabase = await createServiceSupabaseClient();
    const { data } = await supabase
      .from("webhook_events")
      .select("id")
      .eq("stripe_event_id", eventId)
      .single();

    return !!data;
  } catch {
    // Table might not exist yet, or error occurred
    // Proceed with processing to avoid blocking
    return false;
  }
}

/**
 * Mark webhook event as processed
 */
async function markEventProcessed(eventId: string, eventType: string): Promise<void> {
  try {
    const supabase = await createServiceSupabaseClient();
    await supabase
      .from("webhook_events")
      .insert({
        stripe_event_id: eventId,
        event_type: eventType,
        processed_at: new Date().toISOString(),
      })
      .select()
      .single();
  } catch (error) {
    // Log but don't fail - idempotency is best-effort
    logWebhook("error", "Failed to mark event as processed", { eventId, error });
  }
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const body = await req.text();
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;

  // Verify webhook signature
  try {
    event = constructWebhookEvent(body, sig);
  } catch (e) {
    logWebhook("error", "Invalid webhook signature", { error: String(e) });
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  logWebhook("info", "Webhook received", {
    eventId: event.id,
    eventType: event.type,
  });

  // Idempotency check
  const alreadyProcessed = await isEventProcessed(event.id);
  if (alreadyProcessed) {
    logWebhook("info", "Event already processed (idempotent skip)", {
      eventId: event.id,
      eventType: event.type,
    });
    return NextResponse.json({ received: true, idempotent: true });
  }

  const supabase = await createServiceSupabaseClient();

  try {
    // Handle checkout.session.completed
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.user_id;
      const customerId = session.customer as string;
      const subscriptionId = session.subscription as string;

      if (!userId || !customerId) {
        logWebhook("error", "Missing required metadata in checkout session", {
          eventId: event.id,
          hasUserId: !!userId,
          hasCustomerId: !!customerId,
        });
        return NextResponse.json({ received: true, error: "Missing metadata" });
      }

      logWebhook("info", "Processing checkout completion", {
        eventId: event.id,
        userId,
        customerId,
        subscriptionId,
      });

      // Retry-safe upsert (idempotent by design)
      const { error: dbError } = await supabase
        .from("subscriptions")
        .upsert(
          {
            user_id: userId,
            stripe_customer_id: customerId,
            stripe_subscription_id: subscriptionId,
            plan: "pro",
            status: "active",
          },
          { onConflict: "user_id" }
        );

      if (dbError) {
        logWebhook("error", "Database error during checkout processing", {
          eventId: event.id,
          userId,
          error: dbError.message,
        });
        throw dbError;
      }

      logWebhook("info", "Checkout processed successfully", {
        eventId: event.id,
        userId,
        plan: "pro",
      });
    }

    // Handle customer.subscription.updated
    if (event.type === "customer.subscription.updated") {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = sub.customer as string;
      const status = sub.status === "active" ? "active" : "canceled";

      logWebhook("info", "Processing subscription update", {
        eventId: event.id,
        customerId,
        subscriptionId: sub.id,
        status: sub.status,
        cancelAtPeriodEnd: sub.cancel_at_period_end,
      });

      // Find user by customer ID
      const { data: row, error: selectError } = await supabase
        .from("subscriptions")
        .select("user_id")
        .eq("stripe_customer_id", customerId)
        .single();

      if (selectError || !row) {
        logWebhook("error", "Subscription not found for customer", {
          eventId: event.id,
          customerId,
          error: selectError?.message,
        });
        return NextResponse.json({ received: true, error: "Subscription not found" });
      }

      // Retry-safe update
      const { error: updateError } = await supabase
        .from("subscriptions")
        .update({
          status,
          plan: status === "active" ? "pro" : "free",
          stripe_subscription_id: sub.id,
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
          cancel_at_period_end: sub.cancel_at_period_end,
        })
        .eq("user_id", row.user_id);

      if (updateError) {
        logWebhook("error", "Database error during subscription update", {
          eventId: event.id,
          userId: row.user_id,
          error: updateError.message,
        });
        throw updateError;
      }

      logWebhook("info", "Subscription updated successfully", {
        eventId: event.id,
        userId: row.user_id,
        newStatus: status,
        cancelAtPeriodEnd: sub.cancel_at_period_end,
      });
    }

    // Handle customer.subscription.deleted
    if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = sub.customer as string;

      logWebhook("info", "Processing subscription deletion", {
        eventId: event.id,
        customerId,
        subscriptionId: sub.id,
      });

      const { data: row, error: selectError } = await supabase
        .from("subscriptions")
        .select("user_id")
        .eq("stripe_customer_id", customerId)
        .single();

      if (selectError || !row) {
        logWebhook("error", "Subscription not found for deletion", {
          eventId: event.id,
          customerId,
          error: selectError?.message,
        });
        return NextResponse.json({ received: true, error: "Subscription not found" });
      }

      // Retry-safe update to free plan
      const { error: updateError } = await supabase
        .from("subscriptions")
        .update({
          plan: "free",
          status: "canceled",
          stripe_subscription_id: null,
          current_period_end: null,
          cancel_at_period_end: false,
        })
        .eq("user_id", row.user_id);

      if (updateError) {
        logWebhook("error", "Database error during subscription deletion", {
          eventId: event.id,
          userId: row.user_id,
          error: updateError.message,
        });
        throw updateError;
      }

      logWebhook("info", "Subscription deleted successfully - user reverted to free", {
        eventId: event.id,
        userId: row.user_id,
      });
    }

    // Handle invoice.payment_succeeded
    if (event.type === "invoice.payment_succeeded") {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string;
      const subscriptionId = invoice.subscription as string;

      logWebhook("info", "Processing successful payment", {
        eventId: event.id,
        customerId,
        subscriptionId,
        amount: invoice.amount_paid,
      });

      if (subscriptionId) {
        const { data: row, error: selectError } = await supabase
          .from("subscriptions")
          .select("user_id")
          .eq("stripe_customer_id", customerId)
          .single();

        if (selectError || !row) {
          logWebhook("error", "Subscription not found for payment", {
            eventId: event.id,
            customerId,
            error: selectError?.message,
          });
          return NextResponse.json({ received: true, error: "Subscription not found" });
        }

        // Ensure subscription is active after successful payment
        const { error: updateError } = await supabase
          .from("subscriptions")
          .update({
            status: "active",
            plan: "pro",
            current_period_end: invoice.period_end
              ? new Date(invoice.period_end * 1000).toISOString()
              : null,
          })
          .eq("user_id", row.user_id);

        if (updateError) {
          logWebhook("error", "Database error during payment processing", {
            eventId: event.id,
            userId: row.user_id,
            error: updateError.message,
          });
          throw updateError;
        }

        logWebhook("info", "Payment processed - subscription renewed", {
          eventId: event.id,
          userId: row.user_id,
          amount: invoice.amount_paid,
        });
      }
    }

    // Handle invoice.payment_failed
    if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string;

      logWebhook("error", "Payment failed", {
        eventId: event.id,
        customerId,
        amount: invoice.amount_due,
        attemptCount: invoice.attempt_count,
      });

      // Note: We don't cancel immediately - Stripe will retry
      // The customer.subscription.deleted event will handle final cancellation
      logWebhook("info", "Payment failure logged - awaiting Stripe retry logic", {
        eventId: event.id,
        customerId,
      });
    }

    // Mark event as processed (idempotency)
    await markEventProcessed(event.id, event.type);

    const processingTime = Date.now() - startTime;
    logWebhook("info", "Webhook processed successfully", {
      eventId: event.id,
      eventType: event.type,
      processingTimeMs: processingTime,
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    const processingTime = Date.now() - startTime;
    logWebhook("error", "Webhook processing failed", {
      eventId: event.id,
      eventType: event.type,
      error: error instanceof Error ? error.message : String(error),
      processingTimeMs: processingTime,
    });

    // Return 200 to prevent Stripe from retrying
    // We've logged the error for manual investigation
    return NextResponse.json({
      received: true,
      error: "Processing failed - logged for investigation",
    });
  }
}
