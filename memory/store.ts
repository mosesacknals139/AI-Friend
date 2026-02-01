/**
 * Memory Storage Module
 * Handles writing memories to Supabase with embeddings
 */

import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { embedText } from "@/lib/embeddings";
import { StorageError } from "./types";

/**
 * Store a memory with its embedding
 * 
 * @param summary - Memory summary text
 * @param userId - User ID
 * @param confidence - Confidence score (0-1)
 * @returns Memory ID if successful, null if failed
 */
export async function storeMemory(
    summary: string,
    userId: string,
    confidence: number = 0.7
): Promise<string | null> {
    try {
        // Validate inputs
        if (!summary || summary.trim().length === 0) {
            throw new StorageError("Cannot store empty memory");
        }

        if (!userId || userId.trim().length === 0) {
            throw new StorageError("User ID is required");
        }

        if (confidence < 0 || confidence > 1) {
            throw new StorageError("Confidence must be between 0 and 1");
        }

        // Generate embedding
        const embedding = await embedText(summary.trim());

        // Store in database
        const supabase = await createServiceSupabaseClient();
        const { data, error } = await supabase
            .from("memories")
            .insert({
                user_id: userId,
                summary: summary.trim(),
                embedding: embedding,
                confidence: confidence,
            })
            .select("id")
            .single();

        if (error) {
            throw new StorageError("Database insert failed", error);
        }

        return data?.id ?? null;
    } catch (error) {
        // Log error but don't throw - silent failure
        console.error("[Memory Storage] Failed to store memory:", error);
        return null;
    }
}

/**
 * Store multiple memories in batch
 * Returns array of memory IDs (null for failed items)
 */
export async function storeMemoryBatch(
    memories: Array<{ summary: string; userId: string; confidence?: number }>
): Promise<(string | null)[]> {
    const results = await Promise.allSettled(
        memories.map((m) => storeMemory(m.summary, m.userId, m.confidence))
    );

    return results.map((result) => {
        if (result.status === "fulfilled") {
            return result.value;
        }
        return null;
    });
}

/**
 * Delete a memory by ID
 * Only for cleanup/maintenance - not exposed to users
 */
export async function deleteMemory(
    memoryId: string,
    userId: string
): Promise<boolean> {
    try {
        const supabase = await createServiceSupabaseClient();
        const { error } = await supabase
            .from("memories")
            .delete()
            .eq("id", memoryId)
            .eq("user_id", userId);

        if (error) {
            throw new StorageError("Delete failed", error);
        }

        return true;
    } catch (error) {
        console.error("[Memory Storage] Failed to delete memory:", error);
        return false;
    }
}

/**
 * Get memory count for a user
 */
export async function getMemoryCount(userId: string): Promise<number> {
    try {
        const supabase = await createServiceSupabaseClient();
        const { count, error } = await supabase
            .from("memories")
            .select("*", { count: "exact", head: true })
            .eq("user_id", userId);

        if (error) {
            throw new StorageError("Count query failed", error);
        }

        return count ?? 0;
    } catch (error) {
        console.error("[Memory Storage] Failed to count memories:", error);
        return 0;
    }
}
