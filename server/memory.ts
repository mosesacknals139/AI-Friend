// import OpenAI from "openai"; // Removed
import { createServiceSupabaseClient } from "@/lib/supabase/server";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIM = 1536;

export async function embedText(text: string): Promise<number[]> {
  // OpenAI removed. Return dummy vector to satisfy type contract.
  // Memory features are effectively paused.
  return new Array(EMBEDDING_DIM).fill(0);
}

export async function searchMemories(
  queryEmbedding: number[],
  userId: string
): Promise<{ summary: string; confidence: number }[]> {
  const supabase = await createServiceSupabaseClient();
  const { data, error } = await supabase.rpc("match_memories", {
    query_embedding: queryEmbedding,
    match_user_id: userId,
    match_count: 5,
  });
  if (error) return [];
  return (data ?? []).map((r: { summary: string; confidence: number }) => ({
    summary: r.summary,
    confidence: r.confidence,
  }));
}

export async function saveMemory(
  summary: string,
  userId: string,
  confidence: number = 0.7
): Promise<void> {
  const embedding = await embedText(summary);
  const supabase = await createServiceSupabaseClient();
  await supabase.from("memories").insert({
    user_id: userId,
    summary,
    embedding,
    confidence,
  });
}

export async function getRelevantMemories(
  userMessage: string,
  userId: string
): Promise<string> {
  const embedding = await embedText(userMessage);
  const results = await searchMemories(embedding, userId);
  if (results.length === 0) return "";
  return results.map((r) => r.summary).join("\n");
}
