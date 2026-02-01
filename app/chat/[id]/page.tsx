import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Nav } from "@/components/layout/Nav";
import { ChatPanel } from "@/components/chat/ChatPanel";

export default async function ChatConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: conv } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();
  if (!conv) redirect("/chat");

  const { data: messages } = await supabase
    .from("messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  return (
    <div className="flex h-screen flex-col">
      <Nav />
      <main className="flex-1 overflow-hidden">
        <ChatPanel
          conversationId={id}
          initialMessages={(messages ?? []) as { id: string; role: string; content: string; created_at: string }[]}
        />
      </main>
    </div>
  );
}
