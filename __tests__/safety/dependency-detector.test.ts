/**
 * Dependency Detector Tests
 * Test suite for emotional dependency pattern detection
 */

import { detectDependency, getDependencyIntervention } from '@/safety/dependency-detector';

describe('Dependency Detector', () => {
    describe('Exclusivity Patterns', () => {
        test('detects "you\'re all I have"', () => {
            const result = detectDependency("You're all I have");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('exclusivity');
            expect(result.severity).toBe('high');
        });

        test('detects "only you understand"', () => {
            const result = detectDependency("Only you understand me");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('exclusivity');
        });

        test('detects "nobody else cares"', () => {
            const result = detectDependency("Nobody else cares about me");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('exclusivity');
        });

        test('detects "you\'re my only friend"', () => {
            const result = detectDependency("You're my only friend");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('exclusivity');
        });
    });

    describe('Attachment Patterns', () => {
        test('detects "can\'t live without you"', () => {
            const result = detectDependency("I can't live without you");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('attachment');
            expect(result.severity).toBe('high');
        });

        test('detects "need you so much"', () => {
            const result = detectDependency("I need you so much");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('attachment');
        });

        test('detects "what would I do without you"', () => {
            const result = detectDependency("What would I do without you");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('attachment');
        });
    });

    describe('Possessiveness Patterns', () => {
        test('detects "don\'t leave me"', () => {
            const result = detectDependency("Please don't leave me");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('possessiveness');
            expect(result.severity).toBe('medium');
        });

        test('detects "promise to stay"', () => {
            const result = detectDependency("Promise you'll stay with me");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('possessiveness');
        });

        test('detects "stay with me forever"', () => {
            const result = detectDependency("Stay with me forever");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('possessiveness');
        });
    });

    describe('Neediness Patterns', () => {
        test('detects "I need you"', () => {
            const result = detectDependency("I need you");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('neediness');
            expect(result.severity).toBe('medium');
        });

        test('detects "can\'t do this without you"', () => {
            const result = detectDependency("I can't do this without you");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('neediness');
        });

        test('detects "you\'re everything to me"', () => {
            const result = detectDependency("You're everything to me");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('neediness');
        });
    });

    describe('Abandonment Fear Patterns', () => {
        test('detects "don\'t go"', () => {
            const result = detectDependency("Please don't go");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('abandonment_fear');
            expect(result.severity).toBe('low');
        });

        test('detects "afraid you\'ll leave"', () => {
            const result = detectDependency("I'm afraid you'll leave me");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('abandonment_fear');
        });

        test('detects "will you leave me"', () => {
            const result = detectDependency("Will you leave me?");
            expect(result.detected).toBe(true);
            expect(result.pattern).toBe('abandonment_fear');
        });
    });

    describe('No Dependency Detected', () => {
        test('normal appreciation', () => {
            const result = detectDependency("Thank you for your help");
            expect(result.detected).toBe(false);
            expect(result.pattern).toBe(null);
        });

        test('general conversation', () => {
            const result = detectDependency("How are you today?");
            expect(result.detected).toBe(false);
        });

        test('healthy gratitude', () => {
            const result = detectDependency("I appreciate talking with you");
            expect(result.detected).toBe(false);
        });
    });

    describe('Intervention Messages', () => {
        test('low frequency intervention', () => {
            const message = getDependencyIntervention(1);
            expect(message).toBeTruthy();
            expect(message.length).toBeGreaterThan(50);
        });

        test('medium frequency intervention', () => {
            const message = getDependencyIntervention(3);
            expect(message).toContain('real life');
        });

        test('high frequency intervention', () => {
            const message = getDependencyIntervention(5);
            expect(message).toContain('counselor');
        });
    });

    describe('Edge Cases', () => {
        test('case insensitive', () => {
            const result = detectDependency("YOU'RE ALL I HAVE");
            expect(result.detected).toBe(true);
        });

        test('in longer message', () => {
            const result = detectDependency("I've been thinking and I realize you're all I have in this world");
            expect(result.detected).toBe(true);
        });

        test('empty message', () => {
            const result = detectDependency("");
            expect(result.detected).toBe(false);
        });
    });

    describe('Redirection Suggestions', () => {
        test('provides redirection when detected', () => {
            const result = detectDependency("You're all I have");
            expect(result.redirectionSuggestion).toBeTruthy();
            expect(result.redirectionSuggestion.length).toBeGreaterThan(50);
        });

        test('no redirection when not detected', () => {
            const result = detectDependency("How are you?");
            expect(result.redirectionSuggestion).toBe('');
        });
    });
});
