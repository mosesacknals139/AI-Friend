"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface BillingActionsProps {
  isPaid: boolean;
  stripeCustomerId: string | null;
}

export function BillingActions({ isPaid, stripeCustomerId }: BillingActionsProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpgrade() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError("Failed to create checkout session");
        setLoading(false);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  async function handleManageSubscription() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Failed to access portal");
        setLoading(false);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div>
      {error && (
        <p className="mb-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      {isPaid && stripeCustomerId ? (
        <Button onClick={handleManageSubscription} loading={loading}>
          Manage Subscription
        </Button>
      ) : (
        <Button onClick={handleUpgrade} loading={loading}>
          Upgrade to Pro
        </Button>
      )}
    </div>
  );
}
