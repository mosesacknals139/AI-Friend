import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Nav } from "@/components/layout/Nav";
import { ChatPanel } from "@/components/chat/ChatPanel";

export default async function ChatPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex h-screen flex-col">
      <Nav />
      <main className="flex-1 overflow-hidden">
        <ChatPanel conversationId={null} initialMessages={[]} />
      </main>
    </div>
  );
}
