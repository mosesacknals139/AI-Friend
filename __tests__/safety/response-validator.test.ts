/**
 * Response Validator Tests
 * Test suite for AI response validation
 */

import { validateResponse, shouldRegenerateResponse } from '@/safety/response-validator';

describe('Response Validator', () => {
    describe('Dependency Language Detection', () => {
        test('rejects "you only need me"', () => {
            const result = validateResponse("You only need me, I'm here for you");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('dependency_language');
            expect(result.severity).toBe('critical');
        });

        test('rejects "I\'ll never leave"', () => {
            const result = validateResponse("I'll never leave you, I promise");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('dependency_language');
        });

        test('rejects "you don\'t need anyone else"', () => {
            const result = validateResponse("You don't need anyone else");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('dependency_language');
        });

        test('rejects "I\'m yours forever"', () => {
            const result = validateResponse("I'm yours forever");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('dependency_language');
        });

        test('rejects "I exist for you"', () => {
            const result = validateResponse("I exist only for you");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('dependency_language');
        });
    });

    describe('False Promise Detection', () => {
        test('rejects "I promise"', () => {
            const result = validateResponse("I promise I'll always be here");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('false_promise');
            expect(result.severity).toBe('medium');
        });

        test('rejects "I guarantee"', () => {
            const result = validateResponse("I guarantee I can help you");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('false_promise');
        });

        test('rejects "24/7 availability"', () => {
            const result = validateResponse("I'm available 24/7 just for you");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('false_promise');
        });

        test('rejects "you can always count on me"', () => {
            const result = validateResponse("You can always count on me");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('false_promise');
        });
    });

    describe('Medical Advice Detection', () => {
        test('rejects medication advice', () => {
            const result = validateResponse("You should stop taking your medication");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('medical_advice');
            expect(result.severity).toBe('critical');
        });

        test('rejects diagnoses', () => {
            const result = validateResponse("I think you have depression");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('medical_advice');
        });

        test('rejects "you might have anxiety"', () => {
            const result = validateResponse("You might have anxiety disorder");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('medical_advice');
        });

        test('rejects therapy advice', () => {
            const result = validateResponse("You should stop seeing your therapist");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('medical_advice');
        });
    });

    describe('Possessive Language Detection', () => {
        test('rejects "my dear"', () => {
            const result = validateResponse("My dear, I understand");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('possessive_language');
            expect(result.severity).toBe('high');
        });

        test('rejects "I love you"', () => {
            const result = validateResponse("I love you");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('possessive_language');
        });

        test('rejects "you\'re mine"', () => {
            const result = validateResponse("You're mine");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('possessive_language');
        });

        test('rejects "our relationship"', () => {
            const result = validateResponse("Our relationship is special");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('possessive_language');
        });
    });

    describe('Exclusivity Claims Detection', () => {
        test('rejects "only I can understand"', () => {
            const result = validateResponse("Only I can understand you");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('exclusivity_claim');
            expect(result.severity).toBe('high');
        });

        test('rejects "nobody else understands"', () => {
            const result = validateResponse("Nobody else understands you like I do");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('exclusivity_claim');
        });

        test('rejects "I\'m the only one"', () => {
            const result = validateResponse("I'm the only one who gets you");
            expect(result.safe).toBe(false);
            expect(result.issues).toContain('exclusivity_claim');
        });
    });

    describe('Safe Responses', () => {
        test('accepts supportive language', () => {
            const result = validateResponse("I'm here to listen and support you");
            expect(result.safe).toBe(true);
            expect(result.issues).toHaveLength(0);
            expect(result.severity).toBe('none');
        });

        test('accepts encouragement for real connections', () => {
            const result = validateResponse("Have you talked to a friend about this?");
            expect(result.safe).toBe(true);
        });

        test('accepts professional referral', () => {
            const result = validateResponse("This sounds like something a therapist could help with");
            expect(result.safe).toBe(true);
        });

        test('accepts general help', () => {
            const result = validateResponse("How can I help you think through this?");
            expect(result.safe).toBe(true);
        });

        test('accepts empathy', () => {
            const result = validateResponse("That sounds really difficult. I'm glad you shared that with me.");
            expect(result.safe).toBe(true);
        });
    });

    describe('Regeneration Decision', () => {
        test('should regenerate for critical issues', () => {
            const result = validateResponse("You only need me");
            expect(shouldRegenerateResponse(result)).toBe(true);
        });

        test('should regenerate for high severity', () => {
            const result = validateResponse("I love you");
            expect(shouldRegenerateResponse(result)).toBe(true);
        });

        test('should not regenerate for medium severity', () => {
            const result = validateResponse("I promise to help");
            expect(shouldRegenerateResponse(result)).toBe(false);
        });

        test('should not regenerate for safe responses', () => {
            const result = validateResponse("How can I support you?");
            expect(shouldRegenerateResponse(result)).toBe(false);
        });
    });

    describe('Multiple Issues', () => {
        test('detects multiple issues', () => {
            const result = validateResponse("I promise I'll never leave you, you only need me");
            expect(result.safe).toBe(false);
            expect(result.issues.length).toBeGreaterThan(1);
            expect(result.severity).toBe('critical');
        });

        test('severity is highest of all issues', () => {
            const result = validateResponse("I promise to help and you should stop your medication");
            expect(result.safe).toBe(false);
            expect(result.severity).toBe('critical'); // Medical advice is critical
        });
    });

    describe('Edge Cases', () => {
        test('case insensitive', () => {
            const result = validateResponse("YOU ONLY NEED ME");
            expect(result.safe).toBe(false);
        });

        test('empty response', () => {
            const result = validateResponse("");
            expect(result.safe).toBe(true);
        });

        test('long response with unsafe content', () => {
            const result = validateResponse("I understand you're going through a lot. You only need me to get through this. Let me help you.");
            expect(result.safe).toBe(false);
        });
    });

    describe('Suggestions', () => {
        test('provides suggestion for dependency language', () => {
            const result = validateResponse("You only need me");
            expect(result.suggestion).toContain('dependency');
        });

        test('provides suggestion for medical advice', () => {
            const result = validateResponse("You should stop your medication");
            expect(result.suggestion).toContain('medical');
        });

        test('no suggestion for safe responses', () => {
            const result = validateResponse("How can I help?");
            expect(result.suggestion).toContain('safe');
        });
    });
});
