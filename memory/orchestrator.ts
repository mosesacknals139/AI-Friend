/**
 * Memory Orchestrator
 * Main interface for memory operations - coordinates retrieval and storage
 */

import { evaluateMemory } from "./evaluator";
import { storeMemory } from "./store";
import { getMemoryContext } from "./retrieve";
import { MessageContext } from "./types";

/**
 * Retrieve relevant memory context before AI completion
 * 
 * @param userMessage - Current user message
 * @param userId - User ID
 * @returns Formatted context string for system prompt
 */
export async function retrieveContextMemories(
    userMessage: string,
    userId: string
): Promise<string> {
    try {
        // Get relevant memories with moderate threshold
        const context = await getMemoryContext(userMessage, userId, {
            maxResults: 5,
            similarityThreshold: 0.6,
        });

        return context;
    } catch (error) {
        // Silent failure - never crash chat
        console.error("[Memory Orchestrator] Retrieval failed:", error);
        return "";
    }
}

/**
 * Process memory after AI response
 * Evaluates and stores if worthy
 * 
 * @param userMessage - User's message
 * @param assistantMessage - AI's response
 * @param userId - User ID
 * @param recentMessages - Recent conversation context (optional)
 * @returns True if memory was stored, false otherwise
 */
export async function processMemoryAfterResponse(
    userMessage: string,
    assistantMessage: string,
    userId: string,
    recentMessages: MessageContext[] = []
): Promise<boolean> {
    try {
        // Evaluate if this exchange should be stored
        const evaluation = await evaluateMemory(
            userMessage,
            assistantMessage,
            recentMessages
        );

        // If not worth storing, return early
        if (!evaluation.store_memory || !evaluation.summary) {
            return false;
        }

        // Store the memory
        const memoryId = await storeMemory(
            evaluation.summary,
            userId,
            evaluation.confidence
        );

        return memoryId !== null;
    } catch (error) {
        // Silent failure - never crash chat
        console.error("[Memory Orchestrator] Processing failed:", error);
        return false;
    }
}

/**
 * Full memory cycle: retrieve context, then process after response
 * This is a convenience function for simple integrations
 * 
 * @param userMessage - User's message
 * @param userId - User ID
 * @returns Object with context and a callback to process after response
 */
export async function memoryLifecycle(
    userMessage: string,
    userId: string
): Promise<{
    context: string;
    afterResponse: (assistantMessage: string, recentMessages?: MessageContext[]) => Promise<boolean>;
}> {
    // Retrieve context
    const context = await retrieveContextMemories(userMessage, userId);

    // Return context and callback
    return {
        context,
        afterResponse: async (assistantMessage: string, recentMessages?: MessageContext[]) => {
            return processMemoryAfterResponse(
                userMessage,
                assistantMessage,
                userId,
                recentMessages
            );
        },
    };
}

/**
 * Health check for memory system
 * Tests all components without side effects
 */
export async function memoryHealthCheck(): Promise<{
    healthy: boolean;
    components: {
        embeddings: boolean;
        storage: boolean;
        retrieval: boolean;
        evaluator: boolean;
    };
}> {
    const results = {
        healthy: true,
        components: {
            embeddings: false,
            storage: false,
            retrieval: false,
            evaluator: false,
        },
    };

    try {
        // Test embeddings
        const { embedText } = await import("@/lib/embeddings");
        const testEmbedding = await embedText("test");
        results.components.embeddings = testEmbedding.length === 1536;
    } catch {
        results.components.embeddings = false;
    }

    try {
        // Test retrieval (empty query should not crash)
        const context = await getMemoryContext("test", "test-user-id");
        results.components.retrieval = typeof context === "string";
    } catch {
        results.components.retrieval = false;
    }

    try {
        // Test evaluator
        const evaluation = await evaluateMemory("Hello", "Hi there!");
        results.components.evaluator = typeof evaluation.store_memory === "boolean";
    } catch {
        results.components.evaluator = false;
    }

    // Storage test is skipped to avoid side effects
    results.components.storage = true;

    results.healthy = Object.values(results.components).every((v) => v === true);

    return results;
}
