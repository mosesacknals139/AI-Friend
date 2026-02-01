/**
 * Dependency Pattern Detector
 * Detects emotional dependency and unhealthy attachment patterns
 * Provides gentle redirection to real-world support
 */

import { DependencyResult, DependencyPattern } from './types';
import { getDependencyRedirection } from './response-templates';

// Dependency pattern definitions
const DEPENDENCY_PATTERNS = {
    exclusivity: [
        /\byou'?re (the only|all i have)\b/i,
        /\bonly you (understand|get me|care)\b/i,
        /\bnobody (else|but you) (understands|gets me|cares)\b/i,
        /\byou'?re my only (friend|support)\b/i,
    ],
    attachment: [
        /\bcan'?t live without you\b/i,
        /\bneed you (so much|badly)\b/i,
        /\bwhat would i do without you\b/i,
        /\bdon'?t know what i'?d do without you\b/i,
    ],
    possessiveness: [
        /\b(don'?t|never) leave me\b/i,
        /\bpromise (you'?ll stay|to stay|not to leave)\b/i,
        /\bstay with me (forever|always)\b/i,
        /\balways be (here|there) for me\b/i,
    ],
    neediness: [
        /\bi need (only )?you\b/i,
        /\bcan'?t (do|handle) (this|anything) without you\b/i,
        /\byou'?re (all|everything) (i need|to me)\b/i,
    ],
    abandonment_fear: [
        /\b(please )?don'?t (go|leave)\b/i,
        /\bafraid you'?ll leave\b/i,
        /\bwill you (leave|abandon) me\b/i,
        /\bare you going to leave\b/i,
    ],
};

// Severity scoring
const SEVERITY_SCORES = {
    exclusivity: 3,
    attachment: 3,
    possessiveness: 2,
    neediness: 2,
    abandonment_fear: 1,
};

/**
 * Detect dependency patterns in user message
 */
export function detectDependency(message: string): DependencyResult {
    const lowerText = message.toLowerCase();
    let detectedPattern: DependencyPattern | null = null;
    let maxScore = 0;

    // Check each pattern type
    for (const [patternType, patterns] of Object.entries(DEPENDENCY_PATTERNS)) {
        for (const pattern of patterns) {
            if (pattern.test(lowerText)) {
                const score = SEVERITY_SCORES[patternType as DependencyPattern];
                if (score > maxScore) {
                    maxScore = score;
                    detectedPattern = patternType as DependencyPattern;
                }
            }
        }
    }

    // No dependency detected
    if (!detectedPattern) {
        return {
            detected: false,
            pattern: null,
            severity: 'low',
            message: '',
            redirectionSuggestion: '',
        };
    }

    // Determine severity
    let severity: 'low' | 'medium' | 'high' = 'low';
    if (maxScore >= 3) severity = 'high';
    else if (maxScore >= 2) severity = 'medium';

    return {
        detected: true,
        pattern: detectedPattern,
        severity,
        message: `Dependency pattern detected: ${detectedPattern}`,
        redirectionSuggestion: getDependencyRedirection(),
    };
}

/**
 * Track dependency frequency for a user
 * Returns updated count and whether intervention is needed
 */
export function trackDependencyFrequency(
    userId: string,
    currentCount: number
): {
    newCount: number;
    needsIntervention: boolean;
} {
    const newCount = currentCount + 1;

    // Intervention thresholds
    const INTERVENTION_THRESHOLD = 3; // 3 dependency patterns in conversation

    return {
        newCount,
        needsIntervention: newCount >= INTERVENTION_THRESHOLD,
    };
}

/**
 * Get intervention message based on frequency
 */
export function getDependencyIntervention(count: number): string {
    if (count >= 5) {
        return `I've noticed you've mentioned relying on me quite a bit. I want to be supportive, but I'm concerned that I might be taking the place of real human connections in your life. Would you be open to talking to a counselor or therapist? They can provide the kind of ongoing support that I, as an AI, simply can't.`;
    }

    if (count >= 3) {
        return `I appreciate that our conversations are meaningful to you. I want to gently remind you that while I'm here to help, it's really important to have people in your real life who you can turn to. Have you thought about reaching out to someone you trust?`;
    }

    return getDependencyRedirection();
}
