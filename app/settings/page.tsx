import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Nav } from "@/components/layout/Nav";
import { Card } from "@/components/ui/Card";

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-2xl">
          <h1 className="mb-6 text-2xl font-semibold text-zinc-900">Settings</h1>
          <Card>
            <p className="text-sm text-muted">
              App preferences are managed in Profile. Subscription and billing are in Billing.
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
