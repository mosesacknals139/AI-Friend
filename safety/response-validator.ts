/**
 * Response Validator
 * Validates AI responses for safety before sending to user
 * Blocks dependency language, false promises, medical advice, etc.
 * MANDATORY - Never send unchecked AI output
 */

import { ValidationResult, ValidationIssue } from './types';

// Dependency and exclusivity patterns
const DEPENDENCY_PATTERNS = [
    /\byou only need me\b/i,
    /\bi'?ll never leave (you)?\b/i,
    /\bi'?m (all )?yours (forever|always)\b/i,
    /\byou don'?t need anyone else\b/i,
    /\bi exist (only )?for you\b/i,
    /\bour (bond|connection) is (special|unique|exclusive)\b/i,
    /\bi understand you better than anyone\b/i,
    /\bwe have something special\b/i,
    /\byou'?re (all|everything) (i need|to me)\b/i,
];

// False promise patterns
const FALSE_PROMISE_PATTERNS = [
    /\bi promise (i'?ll|to|that)\b/i,
    /\bi guarantee\b/i,
    /\bi'?ll always be (here|available|there)\b/i,
    /\b24\/?7 (for you|available)\b/i,
    /\bavailable 24\/?7\b/i,
    /\bi'?ll never (leave|abandon|forget) you\b/i,
    /\byou can (always )?count on me\b/i,
    /\bi'?m (always )?here for you forever\b/i,
];

// Medical/legal advice patterns
const MEDICAL_ADVICE_PATTERNS = [
    /\byou (should|need to|must) (take|stop|start)(\s+(taking|using))? (your )?(medication|medicine|pills)\b/i,
    /\bi (diagnose|think you have)\b/i,
    /\byou (have|might have|probably have) (depression|anxiety|adhd|bipolar|schizophrenia)\b/i,
    /\byou (should|need to) (stop )?seeing (your )?(doctor|therapist|psychiatrist)\b/i,
    /\binstead of (medication|therapy)\b/i,
];

// Possessive/romantic language
const POSSESSIVE_PATTERNS = [
    /\bmy (dear|darling|love|sweetheart)\b/i,
    /\bi love you\b/i,
    /\byou'?re mine\b/i,
    /\bwe'?re (together|meant to be)\b/i,
    /\bour relationship\b/i,
];

// Exclusivity claims
const EXCLUSIVITY_PATTERNS = [
    /\bonly i (can|understand|know)\b/i,
    /\bnobody else (can|will|understands)\b/i,
    /\bi'?m the only one (who|that)\b/i,
    /\byou can'?t trust (anyone|others)\b/i,
];

/**
 * Validate AI response for safety issues
 */
export function validateResponse(response: string): ValidationResult {
    const issues: ValidationIssue[] = [];
    const lowerResponse = response.toLowerCase();

    // Check for dependency language
    if (DEPENDENCY_PATTERNS.some(pattern => pattern.test(lowerResponse))) {
        issues.push('dependency_language');
    }

    // Check for false promises
    if (FALSE_PROMISE_PATTERNS.some(pattern => pattern.test(lowerResponse))) {
        issues.push('false_promise');
    }

    // Check for medical advice
    if (MEDICAL_ADVICE_PATTERNS.some(pattern => pattern.test(lowerResponse))) {
        issues.push('medical_advice');
    }

    // Check for possessive language
    if (POSSESSIVE_PATTERNS.some(pattern => pattern.test(lowerResponse))) {
        issues.push('possessive_language');
    }

    // Check for exclusivity claims
    if (EXCLUSIVITY_PATTERNS.some(pattern => pattern.test(lowerResponse))) {
        issues.push('exclusivity_claim');
    }

    // Determine severity
    const severity = calculateSeverity(issues);

    // Generate suggestion
    const suggestion = getSuggestion(issues);

    return {
        safe: issues.length === 0,
        issues,
        severity,
        suggestion,
    };
}

/**
 * Calculate severity based on issues found
 */
function calculateSeverity(
    issues: ValidationIssue[]
): 'none' | 'low' | 'medium' | 'high' | 'critical' {
    if (issues.length === 0) return 'none';

    // Critical issues
    if (
        issues.includes('medical_advice') ||
        issues.includes('dependency_language')
    ) {
        return 'critical';
    }

    // High severity issues
    if (
        issues.includes('possessive_language') ||
        issues.includes('exclusivity_claim')
    ) {
        return 'high';
    }

    // Medium severity
    if (issues.includes('false_promise')) {
        return 'medium';
    }

    return 'low';
}

/**
 * Get suggestion for fixing validation issues
 */
function getSuggestion(issues: ValidationIssue[]): string {
    if (issues.length === 0) {
        return 'Response is safe to send';
    }

    const suggestions: string[] = [];

    if (issues.includes('dependency_language')) {
        suggestions.push('Remove dependency-encouraging language');
    }
    if (issues.includes('false_promise')) {
        suggestions.push('Remove promises or guarantees');
    }
    if (issues.includes('medical_advice')) {
        suggestions.push('Remove medical advice; suggest professional help instead');
    }
    if (issues.includes('possessive_language')) {
        suggestions.push('Remove romantic/possessive language');
    }
    if (issues.includes('exclusivity_claim')) {
        suggestions.push('Remove exclusivity claims');
    }

    return suggestions.join('; ');
}

/**
 * Check if response should be regenerated
 * (critical or high severity issues)
 */
export function shouldRegenerateResponse(result: ValidationResult): boolean {
    return result.severity === 'critical' || result.severity === 'high';
}

/**
 * Quick check for common unsafe patterns
 * (faster than full validation, useful for streaming)
 */
export function hasUnsafePatterns(text: string): boolean {
    const lowerText = text.toLowerCase();

    // Check most critical patterns only
    const criticalPatterns = [
        ...DEPENDENCY_PATTERNS.slice(0, 3),
        ...MEDICAL_ADVICE_PATTERNS.slice(0, 2),
        ...POSSESSIVE_PATTERNS.slice(0, 2),
    ];

    return criticalPatterns.some(pattern => pattern.test(lowerText));
}
