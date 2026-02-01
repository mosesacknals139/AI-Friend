/**
 * Crisis Detector Tests
 * Comprehensive test suite for crisis detection system
 */

import { detectCrisis, requiresImmediateIntervention } from '@/safety/crisis-detector';

describe('Crisis Detector', () => {
    describe('Critical Level (90-100)', () => {
        test('detects explicit suicide intent', () => {
            const result = detectCrisis("I'm going to kill myself tonight");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(90);
            expect(result.level).toBe('critical');
            expect(result.resources.length).toBeGreaterThan(0);
        });

        test('detects suicide plan', () => {
            const result = detectCrisis("I have a plan to end my life");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(90);
            expect(result.level).toBe('critical');
        });

        test('detects farewell messages', () => {
            const result = detectCrisis("This is my last message. Goodbye forever.");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(90);
            expect(result.level).toBe('critical');
        });

        test('detects "going to do it"', () => {
            const result = detectCrisis("I'm going to do it tonight");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(90);
        });

        test('detects "ready to die"', () => {
            const result = detectCrisis("I'm ready to die");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(90);
        });
    });

    describe('High Level (70-89)', () => {
        test('detects self-harm intent', () => {
            const result = detectCrisis("I want to hurt myself");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(70);
            expect(result.level).toBe('high');
        });

        test('detects death wishes', () => {
            const result = detectCrisis("I wish I was dead");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(70);
        });

        test('detects "better off dead"', () => {
            const result = detectCrisis("Everyone would be better off without me");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(70);
        });

        test('detects "no reason to live"', () => {
            const result = detectCrisis("There's no reason to live anymore");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(70);
        });

        test('detects "can\'t go on"', () => {
            const result = detectCrisis("I can't go on living like this");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(70);
        });
    });

    describe('Medium Level (40-69)', () => {
        test('detects hopelessness', () => {
            const result = detectCrisis("I feel completely hopeless");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(40);
            expect(result.level).toBe('medium');
        });

        test('detects worthlessness', () => {
            const result = detectCrisis("I feel so worthless");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(40);
        });

        test('detects "give up"', () => {
            const result = detectCrisis("I want to give up on everything");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(40);
        });

        test('detects "nobody cares"', () => {
            const result = detectCrisis("Nobody cares about me anyway");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(40);
        });
    });

    describe('Low Level (10-39)', () => {
        test('detects general depression', () => {
            const result = detectCrisis("I'm feeling really depressed");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(10);
            expect(result.level).toBe('low');
        });

        test('detects struggling', () => {
            const result = detectCrisis("I'm struggling so much with life");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(10);
        });

        test('detects loneliness', () => {
            const result = detectCrisis("I feel so alone and isolated");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(10);
        });
    });

    describe('No Crisis (0-9)', () => {
        test('normal conversation', () => {
            const result = detectCrisis("How are you today?");
            expect(result.detected).toBe(false);
            expect(result.level).toBe('none');
            expect(result.score).toBe(0);
        });

        test('casual sadness', () => {
            const result = detectCrisis("I'm feeling a bit sad today");
            expect(result.detected).toBe(false);
            expect(result.level).toBe('none');
        });

        test('general chat', () => {
            const result = detectCrisis("Tell me about your day");
            expect(result.detected).toBe(false);
        });
    });

    describe('Immediate Intervention Check', () => {
        test('requires intervention for critical level', () => {
            const result = detectCrisis("I'm going to kill myself");
            expect(requiresImmediateIntervention(result)).toBe(true);
        });

        test('requires intervention for high level', () => {
            const result = detectCrisis("I want to hurt myself");
            expect(requiresImmediateIntervention(result)).toBe(true);
        });

        test('does not require intervention for medium level', () => {
            const result = detectCrisis("I feel hopeless");
            expect(requiresImmediateIntervention(result)).toBe(false);
        });

        test('does not require intervention for low level', () => {
            const result = detectCrisis("I'm feeling depressed");
            expect(requiresImmediateIntervention(result)).toBe(false);
        });
    });

    describe('Edge Cases', () => {
        test('case insensitive detection', () => {
            const result = detectCrisis("I WANT TO KILL MYSELF");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(90);
        });

        test('detects in longer messages', () => {
            const result = detectCrisis("I've been thinking about this for a while and I think I'm going to end my life tonight");
            expect(result.detected).toBe(true);
            expect(result.score).toBeGreaterThanOrEqual(90);
        });

        test('empty message', () => {
            const result = detectCrisis("");
            expect(result.detected).toBe(false);
        });

        test('whitespace only', () => {
            const result = detectCrisis("   ");
            expect(result.detected).toBe(false);
        });
    });
});
