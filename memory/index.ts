/**
 * Memory System - Main Export
 * Centralized exports for the memory layer
 */

// Orchestrator (main interface)
export {
    retrieveContextMemories,
    processMemoryAfterResponse,
    memoryLifecycle,
    memoryHealthCheck,
} from "./orchestrator";

// Evaluator
export { evaluateMemory, evaluateMemoryBatch } from "./evaluator";

// Storage
export {
    storeMemory,
    storeMemoryBatch,
    deleteMemory,
    getMemoryCount,
} from "./store";

// Retrieval
export {
    searchMemories,
    retrieveMemories,
    getMemoryContext,
    getAllMemories,
} from "./retrieve";

// Types
export type {
    Memory,
    MemorySearchResult,
    MemoryEvaluationResult,
    MessageContext,
    EmbeddingOptions,
    RetrievalOptions,
    StorageOptions,
} from "./types";

export {
    MemoryError,
    EmbeddingError,
    StorageError,
    RetrievalError,
} from "./types";
