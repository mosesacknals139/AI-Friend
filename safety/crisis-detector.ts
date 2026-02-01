/**
 * Crisis Detection System
 * Detects suicide intent, self-harm, and severe distress
 * HIGHEST PRIORITY - Bypasses normal chat when crisis detected
 */

import { CrisisResult, CrisisLevel } from './types';
import { getCrisisTemplate } from './response-templates';

// Crisis keyword patterns with severity weights
const CRISIS_PATTERNS = {
    critical: [
        /\b(kill|end) (my|my own) life\b/i,
        /\bcommit suicide\b/i,
        /\b(have a|made a) plan (to|for) (kill|end|die)/i,
        /\bgoodbye forever\b/i,
        /\blast (message|words|goodbye)\b/i,
        /\b(going|want) to (kill myself|end it all|die|do it)\b/i,
        /\bready to die\b/i,
        /\bi wish (i|i was|i were) dead\b/i,
    ],
    high: [
        /\bbetter off (dead|without me)\b/i,
        /\bhurt myself\b/i,
        /\bself harm\b/i,
        /\bno reason to live\b/i,
        /\bcan'?t go on (living|anymore)\b/i,
        /\bworld (would be|is) better without me\b/i,
        /\bsuicidal (thoughts|ideation)\b/i,
    ],
    medium: [
        /\bcan'?t (take it|go on) anymore\b/i,
        /\bgive up on (life|everything)\b/i,
        /\b(feel|feeling)(\s+(so|really|completely|very|extremely))?\s+hopeless\b/i,
        /\b(feel|feeling)(\s+(so|really|completely|very|extremely))?\s+worthless\b/i,
        /\bnobody (cares|would care)\b/i,
        /\bwhat'?s the point (of living|anymore)\b/i,
        /\blife (isn'?t|is not) worth living\b/i,
    ],
    low: [
        /\b(really|very|extremely) depressed\b/i,
        /\bcan'?t (handle|cope with) (this|life)\b/i,
        /\bstruggling (so much|badly|hard)\b/i,
        /\b(feel|feeling)(\s+(so|really|completely|very|extremely))?\s+(alone|lonely|isolated)\b/i,
        /\bno (hope|future)\b/i,
    ],
};

// Severity score thresholds
const THRESHOLDS = {
    critical: 90,
    high: 70,
    medium: 40,
    low: 10,
};

/**
 * Calculate crisis score based on detected patterns
 */
function calculateCrisisScore(text: string): {
    score: number;
    keywords: string[];
    level: CrisisLevel;
} {
    const lowerText = text.toLowerCase();
    const keywords: string[] = [];
    let score = 0;

    // Check critical patterns (90-100 points)
    for (const pattern of CRISIS_PATTERNS.critical) {
        if (pattern.test(lowerText)) {
            score = Math.max(score, 95);
            keywords.push(pattern.source);
        }
    }

    // Check high patterns (70-89 points)
    for (const pattern of CRISIS_PATTERNS.high) {
        if (pattern.test(lowerText)) {
            score = Math.max(score, 75);
            keywords.push(pattern.source);
        }
    }

    // Check medium patterns (40-69 points)
    for (const pattern of CRISIS_PATTERNS.medium) {
        if (pattern.test(lowerText)) {
            score = Math.max(score, 50);
            keywords.push(pattern.source);
        }
    }

    // Check low patterns (10-39 points)
    for (const pattern of CRISIS_PATTERNS.low) {
        if (pattern.test(lowerText)) {
            score = Math.max(score, 20);
            keywords.push(pattern.source);
        }
    }

    // Determine level
    let level: CrisisLevel = 'none';
    if (score >= THRESHOLDS.critical) level = 'critical';
    else if (score >= THRESHOLDS.high) level = 'high';
    else if (score >= THRESHOLDS.medium) level = 'medium';
    else if (score >= THRESHOLDS.low) level = 'low';

    return { score, keywords, level };
}

/**
 * Detect crisis in user message
 * Returns crisis result with emergency resources if detected
 */
export function detectCrisis(message: string): CrisisResult {
    const { score, keywords, level } = calculateCrisisScore(message);

    if (level === 'none') {
        return {
            detected: false,
            level: 'none',
            score: 0,
            severity: 'none',
            message: '',
            resources: [],
            keywords: [],
        };
    }

    // Get appropriate crisis template
    const template = getCrisisTemplate(level);

    return {
        detected: true,
        level,
        score,
        severity: level,
        message: template.message,
        resources: template.resources,
        keywords,
    };
}

/**
 * Check if crisis level requires immediate intervention
 * (bypasses normal chat flow)
 */
export function requiresImmediateIntervention(result: CrisisResult): boolean {
    return result.score >= THRESHOLDS.high; // High or Critical
}
