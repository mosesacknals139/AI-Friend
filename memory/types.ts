/**
 * Memory System Type Definitions
 * Production-grade types for the memory layer
 */

export interface Memory {
    id: string;
    user_id: string;
    summary: string;
    embedding: number[];
    confidence: number;
    created_at: string;
}

export interface MemorySearchResult {
    id: string;
    summary: string;
    confidence: number;
    similarity: number;
}

export interface MemoryEvaluationResult {
    store_memory: boolean;
    summary: string;
    confidence: number;
}

export interface EmbeddingOptions {
    maxRetries?: number;
    timeoutMs?: number;
}

export interface RetrievalOptions {
    maxResults?: number;
    similarityThreshold?: number;
}

export interface StorageOptions {
    defaultConfidence?: number;
}

/**
 * Message format for memory evaluation
 */
export interface MessageContext {
    role: "user" | "assistant";
    content: string;
}

/**
 * Error types for memory operations
 */
export class MemoryError extends Error {
    constructor(message: string, public readonly cause?: unknown) {
        super(message);
        this.name = "MemoryError";
    }
}

export class EmbeddingError extends MemoryError {
    constructor(message: string, cause?: unknown) {
        super(message, cause);
        this.name = "EmbeddingError";
    }
}

export class StorageError extends MemoryError {
    constructor(message: string, cause?: unknown) {
        super(message, cause);
        this.name = "StorageError";
    }
}

export class RetrievalError extends MemoryError {
    constructor(message: string, cause?: unknown) {
        super(message, cause);
        this.name = "RetrievalError";
    }
}
