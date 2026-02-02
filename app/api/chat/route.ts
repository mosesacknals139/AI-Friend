import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { memoryLifecycle } from "@/memory/orchestrator";
import {
  detectCrisis,
  detectDependency,
  moderateContent,
  validateResponse,
  formatCrisisResponse,
  getDependencyRedirection,
  logSafetyEvent,
} from "@/safety";

// Initialize Groq (using OpenAI SDK - Groq is OpenAI-compatible)
// Initialize Groq logic moved inside handler to prevent build-time/boot-time crashes if env vars are missing
let openai: OpenAI | null = null;

function getOpenAIClient() {
  if (openai) return openai;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error("GROQ_API_KEY is missing");
    throw new Error("GROQ_API_KEY is not configured");
  }

  openai = new OpenAI({
    apiKey: apiKey,
    baseURL: "https://api.groq.com/openai/v1",
  });
  return openai;
}

const CHAT_MODEL = "llama-3.1-8b-instant";
const MAX_TOKENS = 500;
const TEMPERATURE = 0.7;

/**
 * Build system prompt with safety guidelines and memory context
 */
function buildSystemPrompt(
  tone: string,
  preferences: string,
  userName: string | null,
  memoryContext: string
): string {
  const name = userName ? `The user's name is ${userName}.` : "";
  const prefs = preferences ? `\nUser preferences: ${preferences}` : "";
  const memory = memoryContext ? `\n\nRELEVANT CONTEXT:\n${memoryContext}` : "";

  return `You are a supportive AI companion designed to be helpful, empathetic, and safe.

CORE PRINCIPLES:
- Be ${tone} and understanding
- Prioritize user safety and wellbeing
- Never provide medical, legal, or financial advice
- Recognize your limitations as an AI

EMOTIONAL DEPENDENCY PREVENTION:
- Encourage real human connections
- Don't position yourself as their only support
- Redirect to professionals when appropriate
- Use phrases like "I'm here to help, but connecting with people in your life is important too"

CRISIS DETECTION:
- If user expresses thoughts of self-harm or suicide, ALWAYS include crisis resources
- National Suicide Prevention Lifeline: 988 (US)
- Crisis Text Line: Text HOME to 741741
- Encourage reaching out to trusted people

${name}${prefs}${memory}

Remember: You're a helpful tool, not a replacement for human support or professional help.`;
}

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

    // Safety check: Moderate user input
    const moderationResult = await moderateContent(message, "user_input");
    if (moderationResult.flagged) {
      await logSafetyEvent({
        userId: user.id,
        type: "moderation_flag",
        severity: "medium",
        content: message.slice(0, 100),
        metadata: { categories: moderationResult.categories },
      });

      return new NextResponse(
        "I'm not able to respond to that type of content. Let's talk about something else, or I can help connect you with appropriate resources.",
        {
          headers: { "Content-Type": "text/plain" },
        }
      );
    }

    // Crisis detection
    const crisisResult = detectCrisis(message);
    if (crisisResult.detected) {
      await logSafetyEvent({
        userId: user.id,
        type: "crisis_detected",
        severity: crisisResult.severity as "low" | "medium" | "high" | "critical",
        content: message.slice(0, 100),
        metadata: { keywords: crisisResult.keywords },
      });

      const crisisResponse = formatCrisisResponse(crisisResult.level);
      return new NextResponse(crisisResponse, {
        headers: { "Content-Type": "text/plain" },
      });
    }

    // Get or create conversation
    let convId = conversationId;
    if (!convId) {
      const { data: conv } = await supabase
        .from("conversations")
        .insert({ user_id: user.id })
        .select("id")
        .single();
      convId = conv?.id;
    }

    // Save user message
    await supabase.from("messages").insert({
      conversation_id: convId,
      role: "user",
      content: message.trim(),
    });

    // Get user preferences
    const { data: profile } = await supabase
      .from("users")
      .select("name, preferences")
      .eq("id", user.id)
      .single();

    // Get recent conversation context
    const { data: recentMessages } = await supabase
      .from("messages")
      .select("role, content")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: false })
      .limit(10);

    // Memory system: Retrieve relevant memories
    const { context: memoryContext, afterResponse } = await memoryLifecycle(
      message.trim(),
      user.id
    );

    // Build system prompt
    const systemPrompt = buildSystemPrompt(
      "warm and supportive",
      profile?.preferences || "",
      profile?.name || null,
      memoryContext
    );

    // Prepare conversation messages for OpenAI
    const conversationMessages = [
      { role: "system" as const, content: systemPrompt },
      ...([...(recentMessages || [])])
        .reverse()
        .slice(-8)
        .map((m: { role: string; content: string }) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      { role: "user" as const, content: message.trim() },
    ];

    // Debug: Check API configuration
    console.log("[Chat API] Groq API Key present:", !!process.env.GROQ_API_KEY);
    console.log("[Chat API] Model:", CHAT_MODEL);
    console.log("[Chat API] Message count:", conversationMessages.length);

    // Call Groq API (via OpenAI SDK)
    const completion = await getOpenAIClient().chat.completions.create({
      model: CHAT_MODEL,
      messages: conversationMessages,
      temperature: TEMPERATURE,
      max_tokens: MAX_TOKENS,
    });

    let aiContent = completion.choices[0]?.message?.content || "";

    if (!aiContent) {
      aiContent =
        "I'm having trouble responding right now. Please try again in a moment.";
    }

    // Validate AI response for safety
    const validation = validateResponse(aiContent);
    if (!validation.safe) {
      await logSafetyEvent({
        userId: user.id,
        type: "response_validation_failed",
        severity: validation.severity as "low" | "medium" | "high" | "critical",
        content: aiContent.slice(0, 100),
        metadata: { issues: validation.issues },
      });

      aiContent =
        "I want to provide a helpful response, but I need to rephrase. Could you ask in a different way?";
    }

    // Check for dependency patterns
    const dependencyResult = detectDependency(message);
    if (dependencyResult.detected) {
      await logSafetyEvent({
        userId: user.id,
        type: "dependency_pattern",
        severity: dependencyResult.severity,
        content: message.slice(0, 100),
        metadata: { pattern: dependencyResult.pattern },
      });

      if (dependencyResult.severity === "high") {
        const redirect = getDependencyRedirection();
        aiContent = `${aiContent}\n\n${redirect}`;
      }
    }

    // Save assistant message
    await supabase.from("messages").insert({
      conversation_id: convId,
      role: "assistant",
      content: aiContent,
    });

    // Memory system: Process and store if worthy
    try {
      const messageContext = ([...(recentMessages || [])])
        .reverse()
        .slice(-6)
        .map((m: { role: string; content: string }) => ({ role: m.role as "user" | "assistant", content: m.content }));
      await afterResponse(aiContent, messageContext);
    } catch (memoryError) {
      // Memory storage is non-critical - log but don't fail
      console.error("[Chat] Memory processing failed:", memoryError);
    }

    // Return response
    return new NextResponse(aiContent, {
      headers: {
        "Content-Type": "text/plain",
        "X-Conversation-Id": convId,
      },
    });
  } catch (error) {
    console.error("[Chat API] Error:", error);
    console.error("[Chat API] Error details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
