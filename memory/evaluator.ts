/**
 * Memory Promotion Evaluator
 * Decides what information should be stored in long-term memory
 */

import OpenAI from "openai";
import { MemoryEvaluationResult, MessageContext } from "./types";

const EVALUATION_MODEL = "gpt-4o-mini";
const MAX_CONTEXT_LENGTH = 500;
const EVALUATION_TIMEOUT_MS = 8000;

/**
 * System prompt for memory evaluation
 * Strict guidelines on what to store vs. ignore
 */
const EVALUATION_SYSTEM_PROMPT = `You are a memory evaluation system. Your job is to decide if information should be stored in long-term memory.

STORE ONLY:
✓ Identity facts (name, age, location, occupation, family)
✓ Preferences (likes, dislikes, hobbies, interests)
✓ Repeated information (things mentioned multiple times)
✓ Goals and aspirations
✓ Emotional patterns (if constructive)
✓ Long-term traits and characteristics

NEVER STORE:
✗ Medical diagnoses or health conditions
✗ Passwords, API keys, or secrets
✗ Sensitive personal data (SSN, credit cards)
✗ Raw chat logs or transcripts
✗ Temporary tasks or to-do items
✗ Trivial small talk
✗ Harmful or dangerous information

RESPONSE FORMAT (strict JSON):
{
  "store_memory": true/false,
  "summary": "1-2 sentence factual summary" or "",
  "confidence": 0.0-1.0
}

If not worth storing, return:
{
  "store_memory": false,
  "summary": "",
  "confidence": 0.0
}`;

/**
 * Get OpenAI client
 */
function getOpenAIClient(): OpenAI {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
        throw new Error("OPENAI_API_KEY not set");
    }
    return new OpenAI({ apiKey, timeout: EVALUATION_TIMEOUT_MS });
}

/**
 * Evaluate whether to store a memory based on conversation context
 * 
 * @param userMessage - Current user message
 * @param assistantMessage - AI response
 * @param recentMessages - Last 6 messages for context (optional)
 * @returns Evaluation result with store decision, summary, and confidence
 */
export async function evaluateMemory(
    userMessage: string,
    assistantMessage: string,
    recentMessages: MessageContext[] = []
): Promise<MemoryEvaluationResult> {
    try {
        // Build context from recent messages
        const contextLines: string[] = [];

        if (recentMessages.length > 0) {
            contextLines.push("Recent conversation context:");
            recentMessages.slice(-6).forEach((msg) => {
                const truncated = msg.content.slice(0, MAX_CONTEXT_LENGTH);
                contextLines.push(`${msg.role}: ${truncated}`);
            });
            contextLines.push("");
        }

        contextLines.push(`Current exchange:`);
        contextLines.push(`user: ${userMessage.slice(0, MAX_CONTEXT_LENGTH)}`);
        contextLines.push(`assistant: ${assistantMessage.slice(0, MAX_CONTEXT_LENGTH)}`);

        const userPrompt = contextLines.join("\n");

        const client = getOpenAIClient();

        const completion = await client.chat.completions.create({
            model: EVALUATION_MODEL,
            messages: [
                { role: "system", content: EVALUATION_SYSTEM_PROMPT },
                { role: "user", content: userPrompt },
            ],
            temperature: 0.3, // Low temperature for consistent evaluation
            max_tokens: 200,
            response_format: { type: "json_object" },
        });

        const responseText = completion.choices[0]?.message?.content?.trim();

        if (!responseText) {
            return { store_memory: false, summary: "", confidence: 0 };
        }

        // Parse JSON response
        const parsed = JSON.parse(responseText) as {
            store_memory?: boolean;
            summary?: string;
            confidence?: number;
        };

        // Validate and sanitize response
        const storeMemory = parsed.store_memory === true;
        const summary = (parsed.summary || "").trim();
        const confidence = Math.max(0, Math.min(1, parsed.confidence || 0.7));

        // Additional safety checks
        if (storeMemory && summary.length === 0) {
            return { store_memory: false, summary: "", confidence: 0 };
        }

        // Filter out sensitive patterns
        if (storeMemory && containsSensitiveInfo(summary)) {
            return { store_memory: false, summary: "", confidence: 0 };
        }

        return {
            store_memory: storeMemory,
            summary: summary,
            confidence: confidence,
        };
    } catch (error) {
        // Silent failure - never crash the chat
        console.error("[Memory Evaluator] Error:", error);
        return { store_memory: false, summary: "", confidence: 0 };
    }
}

/**
 * Check if text contains sensitive information patterns
 */
function containsSensitiveInfo(text: string): boolean {
    const lowerText = text.toLowerCase();

    const sensitivePatterns = [
        /password/i,
        /api[_\s]?key/i,
        /secret/i,
        /ssn/i,
        /social security/i,
        /credit card/i,
        /\b\d{3}-\d{2}-\d{4}\b/, // SSN pattern
        /\b\d{16}\b/, // Credit card pattern
        /diagnosed with/i,
        /prescription/i,
        /medication/i,
    ];

    return sensitivePatterns.some((pattern) => pattern.test(lowerText));
}

/**
 * Batch evaluate multiple message pairs
 * Returns only successful evaluations
 */
export async function evaluateMemoryBatch(
    pairs: Array<{ userMessage: string; assistantMessage: string }>
): Promise<MemoryEvaluationResult[]> {
    const results = await Promise.allSettled(
        pairs.map((pair) => evaluateMemory(pair.userMessage, pair.assistantMessage))
    );

    return results
        .filter((r) => r.status === "fulfilled")
        .map((r) => (r as PromiseFulfilledResult<MemoryEvaluationResult>).value);
}
