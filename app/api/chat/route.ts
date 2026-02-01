import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { message, conversationId } = await req.json();

    if (!message?.trim()) {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    // 1. Get Conversation ID
    let convId = conversationId;
    if (!convId) {
      const { data: conv } = await supabase.from("conversations").insert({ user_id: user.id }).select("id").single();
      convId = conv?.id;
    }

    // 2. Save User Message
    await supabase.from("messages").insert({
      conversation_id: convId,
      role: "user",
      content: message.trim(),
    });

    // 3. Call Ollama (Local LLM)
    // Timeout logic (60s) using AbortController
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    let aiContent = "";

    try {
      const response = await fetch("http://localhost:11434/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "phi3",
          prompt: message.trim(),
          stream: false
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Ollama Error: ${response.statusText}`);
      }

      const data = await response.json();
      aiContent = data.response;

    } catch (fetchError) {
      clearTimeout(timeoutId);
      console.error("Local AI failed:", fetchError);
      return NextResponse.json({ error: "Local AI service unavailable" }, { status: 503 });
    }

    // 4. Save Assistant Message
    await supabase.from("messages").insert({
      conversation_id: convId,
      role: "assistant",
      content: aiContent,
    });

    // 5. Return Text to frontend 
    // Returning raw text mimics the stream format the frontend expects (it decodes bytes -> text)
    return new NextResponse(aiContent, {
      headers: {
        "Content-Type": "text/plain",
        "X-Conversation-Id": convId
      }
    });

  } catch (err) {
    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}
