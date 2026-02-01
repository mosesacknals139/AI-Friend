import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Nav } from "@/components/layout/Nav";
import { Card } from "@/components/ui/Card";
import { ProfileForm } from "./ProfileForm";

export default async function ProfilePage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("user_profile")
    .select("tone, display_name")
    .eq("user_id", user.id)
    .single();

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-2xl">
          <h1 className="mb-6 text-2xl font-semibold text-zinc-900">Profile</h1>
          <Card>
            <ProfileForm
              defaultTone={(profile?.tone as string) ?? ""}
              defaultDisplayName={(profile?.display_name as string) ?? ""}
            />
          </Card>
        </div>
      </main>
    </div>
  );
}
