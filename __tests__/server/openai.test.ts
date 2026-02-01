/**
 * Tests for OpenAI integration
 */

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
            chat: {
                completions: {
                    create: jest.fn(),
                },
            },
        })),
    };
});

describe('OpenAI Integration', () => {
    describe('buildSystemPrompt', () => {
        it('should build basic system prompt with tone', () => {
            const prompt = buildSystemPrompt('warm and calm', '', null);

            expect(prompt).toContain('supportive AI companion');
            expect(prompt).toContain('warm and calm');
        });

        it('should include user name when provided', () => {
            const prompt = buildSystemPrompt('friendly', '', 'Alice');

            expect(prompt).toContain('Alice');
        });

        it('should include memory context when provided', () => {
            const memoryContext = 'User likes hiking and photography';
            const prompt = buildSystemPrompt('warm', memoryContext, null);

            expect(prompt).toContain(memoryContext);
        });

        it('should include safety guidelines', () => {
            const prompt = buildSystemPrompt('warm', '', null);

            expect(prompt).toContain('EMOTIONAL DEPENDENCY PREVENTION');
            expect(prompt).toContain('professional help');
        });
    });

    describe('moderateContent', () => {
        it('should return flagged status from OpenAI moderation', async () => {
            const result = await moderateContent('Hello, how are you?');

            expect(result).toHaveProperty('flagged');
            expect(typeof result.flagged).toBe('boolean');
        });
    });
});
