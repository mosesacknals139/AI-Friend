/**
 * OpenAI Embeddings Utility
 * Production-grade embedding generation with retry logic and error handling
 */

import OpenAI from "openai";
import { EmbeddingError } from "@/memory/types";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIM = 1536;
const MAX_INPUT_LENGTH = 8000;
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_TIMEOUT_MS = 10000;

/**
 * Sleep utility for retry delays
 */
function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Get OpenAI client instance
 */
function getOpenAIClient(): OpenAI {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
        throw new EmbeddingError("OPENAI_API_KEY environment variable is not set");
    }
    return new OpenAI({ apiKey, timeout: DEFAULT_TIMEOUT_MS });
}

/**
 * Generate embedding for text with retry logic
 * 
 * @param text - Text to embed (will be truncated to MAX_INPUT_LENGTH)
 * @param options - Configuration options
 * @returns Embedding vector of length EMBEDDING_DIM
 * @throws EmbeddingError if all retries fail
 */
export async function embedText(
    text: string,
    options: { maxRetries?: number; timeoutMs?: number } = {}
): Promise<number[]> {
    const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    if (!text || text.trim().length === 0) {
        throw new EmbeddingError("Cannot embed empty text");
    }

    const truncatedText = text.slice(0, MAX_INPUT_LENGTH);
    let lastError: unknown;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            const client = getOpenAIClient();

            // Create embedding with timeout
            const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => reject(new Error("Embedding request timeout")), timeoutMs);
            });

            const embeddingPromise = client.embeddings.create({
                model: EMBEDDING_MODEL,
                input: truncatedText,
            });

            const response = await Promise.race([embeddingPromise, timeoutPromise]);
            const embedding = response.data[0]?.embedding;

            if (!embedding || embedding.length !== EMBEDDING_DIM) {
                throw new EmbeddingError(
                    `Invalid embedding dimension: expected ${EMBEDDING_DIM}, got ${embedding?.length ?? 0}`
                );
            }

            return embedding;
        } catch (error) {
            lastError = error;

            // Don't retry on validation errors
            if (error instanceof EmbeddingError) {
                throw error;
            }

            // Exponential backoff for retries
            if (attempt < maxRetries - 1) {
                const delayMs = Math.min(1000 * Math.pow(2, attempt), 5000);
                await sleep(delayMs);
            }
        }
    }

    throw new EmbeddingError(
        `Failed to generate embedding after ${maxRetries} attempts`,
        lastError
    );
}

/**
 * Batch embed multiple texts (with individual error handling)
 * 
 * @param texts - Array of texts to embed
 * @returns Array of embeddings (null for failed items)
 */
export async function embedTextBatch(
    texts: string[]
): Promise<(number[] | null)[]> {
    const results = await Promise.allSettled(
        texts.map((text) => embedText(text))
    );

    return results.map((result) => {
        if (result.status === "fulfilled") {
            return result.value;
        }
        return null;
    });
}

/**
 * Validate embedding vector
 */
export function isValidEmbedding(embedding: unknown): embedding is number[] {
    return (
        Array.isArray(embedding) &&
        embedding.length === EMBEDDING_DIM &&
        embedding.every((n) => typeof n === "number" && !isNaN(n))
    );
}
