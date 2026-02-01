/**
 * Unit tests for chat API route logic
 * Note: These test the business logic, not the full Next.js route handler
 */

import { checkRateLimit } from '@/server/rate-limit';
import { buildSystemPrompt, moderateContent } from '@/server/openai';

// Mock OpenAI
jest.mock('openai', () => {
    return {
        __esModule: true,
        default: jest.fn().mockImplementation(() => ({
            moderations: {
                create: jest.fn().mockResolvedValue({
                    results: [{ flagged: false }],
                }),
            },
        })),
    };
});

describe('Chat API Business Logic', () => {
    describe('Rate Limiting', () => {
        it('should allow paid users unlimited requests', () => {
            const result = checkRateLimit('paid-user', true);
            expect(result.ok).toBe(true);
            expect(result.remaining).toBe(999);
        });

        it('should enforce limits for free users', () => {
            const userId = `free-user-${Date.now()}`;
            const maxRequests = parseInt(process.env.DAILY_MESSAGE_CAP_FREE ?? '10', 10);

            // Make max requests
            for (let i = 0; i < maxRequests; i++) {
                checkRateLimit(userId, false);
            }

            // Next request should be blocked
            const result = checkRateLimit(userId, false);
            expect(result.ok).toBe(false);
        });
    });

    describe('Content Moderation', () => {
        it('should check content for safety', async () => {
            const result = await moderateContent('Hello, how are you?');
            expect(result).toHaveProperty('flagged');
            expect(typeof result.flagged).toBe('boolean');
        });
    });

    describe('System Prompt Building', () => {
        it('should include safety guidelines', () => {
            const prompt = buildSystemPrompt('warm', '', null);
            expect(prompt).toContain('supportive AI companion');
            expect(prompt).toContain('EMOTIONAL DEPENDENCY PREVENTION');
        });

        it('should include user preferences', () => {
            const prompt = buildSystemPrompt('friendly', 'User likes hiking', 'Alice');
            expect(prompt).toContain('friendly');
            expect(prompt).toContain('User likes hiking');
            expect(prompt).toContain('Alice');
        });
    });
});
