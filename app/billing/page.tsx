import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getSubscriptionDetails } from "@/server/subscription";
import { Nav } from "@/components/layout/Nav";
import { Card } from "@/components/ui/Card";
import { BillingActions } from "./BillingActions";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; cancel?: string }>;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const sub = await getSubscriptionDetails(user.id);
  const params = await searchParams;

  // Format renewal date
  const renewalDate = sub.current_period_end
    ? new Date(sub.current_period_end).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    : null;

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-2xl">
          <h1 className="mb-6 text-2xl font-semibold text-zinc-900">Billing</h1>
          {params.success === "1" && (
            <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
              Subscription active. You now have long-term memory and higher limits.
            </p>
          )}
          {params.cancel === "1" && (
            <p className="mb-4 text-sm text-muted">Checkout was canceled.</p>
          )}
          {sub.plan === "pro" && sub.status === "active" ? (
            <Card>
              <p className="mb-4 text-sm text-zinc-700">
                You're on the <strong>Pro</strong> plan. Long-term memory and higher limits are enabled.
              </p>
              {renewalDate && !sub.cancel_at_period_end && (
                <p className="mb-4 text-sm text-zinc-600">
                  Your subscription renews on <strong>{renewalDate}</strong>.
                </p>
              )}
              {sub.cancel_at_period_end && renewalDate && (
                <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  Your subscription will cancel on <strong>{renewalDate}</strong>. You'll still have access until then.
                </p>
              )}
              <BillingActions
                isPaid={true}
                stripeCustomerId={sub.stripe_customer_id}
              />
            </Card>
          ) : (
            <Card>
              <p className="mb-4 text-sm text-zinc-700">
                Free plan: daily message cap, no long-term memory.
              </p>
              <p className="mb-4 text-sm text-zinc-700">
                Upgrade to Pro for memory and higher limits.
              </p>
              <BillingActions isPaid={false} stripeCustomerId={null} />
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
