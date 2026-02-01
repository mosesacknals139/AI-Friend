/**
 * Memory Retrieval Module
 * Handles vector similarity search for relevant memories
 */

import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { embedText } from "@/lib/embeddings";
import { MemorySearchResult, RetrievalError } from "./types";

const DEFAULT_MAX_RESULTS = 5;
const DEFAULT_SIMILARITY_THRESHOLD = 0.5;

/**
 * Search for memories using vector similarity
 * 
 * @param queryEmbedding - Pre-computed embedding vector
 * @param userId - User ID
 * @param options - Search options
 * @returns Array of matching memories with similarity scores
 */
export async function searchMemories(
    queryEmbedding: number[],
    userId: string,
    options: {
        maxResults?: number;
        similarityThreshold?: number;
    } = {}
): Promise<MemorySearchResult[]> {
    try {
        const maxResults = options.maxResults ?? DEFAULT_MAX_RESULTS;
        const similarityThreshold = options.similarityThreshold ?? DEFAULT_SIMILARITY_THRESHOLD;

        if (!userId || userId.trim().length === 0) {
            throw new RetrievalError("User ID is required");
        }

        if (!Array.isArray(queryEmbedding) || queryEmbedding.length !== 1536) {
            throw new RetrievalError("Invalid embedding dimension");
        }

        const supabase = await createServiceSupabaseClient();

        const { data, error } = await supabase.rpc("match_memories", {
            query_embedding: queryEmbedding,
            match_user_id: userId,
            match_count: maxResults,
            similarity_threshold: similarityThreshold,
        });

        if (error) {
            throw new RetrievalError("Database query failed", error);
        }

        if (!data || !Array.isArray(data)) {
            return [];
        }

        return data.map((row) => ({
            id: row.id,
            summary: row.summary,
            confidence: parseFloat(row.confidence) || 0.7,
            similarity: parseFloat(row.similarity) || 0,
        }));
    } catch (error) {
        // Silent failure - return empty array
        console.error("[Memory Retrieval] Search failed:", error);
        return [];
    }
}

/**
 * Retrieve relevant memories for a query text
 * 
 * @param queryText - Text to search for
 * @param userId - User ID
 * @param options - Search options
 * @returns Array of matching memories
 */
export async function retrieveMemories(
    queryText: string,
    userId: string,
    options: {
        maxResults?: number;
        similarityThreshold?: number;
    } = {}
): Promise<MemorySearchResult[]> {
    try {
        if (!queryText || queryText.trim().length === 0) {
            return [];
        }

        // Generate embedding for query
        const embedding = await embedText(queryText.trim());

        // Search with embedding
        return await searchMemories(embedding, userId, options);
    } catch (error) {
        console.error("[Memory Retrieval] Failed to retrieve memories:", error);
        return [];
    }
}

/**
 * Get relevant memories formatted as context string
 * 
 * @param queryText - Text to search for
 * @param userId - User ID
 * @param options - Search options
 * @returns Formatted context string for AI prompt
 */
export async function getMemoryContext(
    queryText: string,
    userId: string,
    options: {
        maxResults?: number;
        similarityThreshold?: number;
    } = {}
): Promise<string> {
    try {
        const memories = await retrieveMemories(queryText, userId, options);

        if (memories.length === 0) {
            return "";
        }

        // Filter by confidence and similarity
        const relevantMemories = memories.filter(
            (m) => m.confidence >= 0.5 && m.similarity >= 0.6
        );

        if (relevantMemories.length === 0) {
            return "";
        }

        // Format as bullet points
        const facts = relevantMemories.map((m) => `- ${m.summary}`);
        return facts.join("\n");
    } catch (error) {
        console.error("[Memory Retrieval] Failed to get context:", error);
        return "";
    }
}

/**
 * Get all memories for a user (for debugging/admin)
 * Limited to prevent abuse
 */
export async function getAllMemories(
    userId: string,
    limit: number = 50
): Promise<MemorySearchResult[]> {
    try {
        const supabase = await createServiceSupabaseClient();

        const { data, error } = await supabase
            .from("memories")
            .select("id, summary, confidence, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(limit);

        if (error) {
            throw new RetrievalError("Database query failed", error);
        }

        if (!data) {
            return [];
        }

        return data.map((row) => ({
            id: row.id,
            summary: row.summary,
            confidence: parseFloat(row.confidence) || 0.7,
            similarity: 1.0, // Not applicable for non-vector queries
        }));
    } catch (error) {
        console.error("[Memory Retrieval] Failed to get all memories:", error);
        return [];
    }
}
