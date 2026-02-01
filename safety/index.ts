/**
 * Safety System - Public API
 * Central export point for all safety modules
 */

// Crisis Detection
export {
    detectCrisis,
    requiresImmediateIntervention,
} from './crisis-detector';

// Dependency Detection
export {
    detectDependency,
    trackDependencyFrequency,
    getDependencyIntervention,
} from './dependency-detector';

// Moderation
export {
    moderateContent,
    isSelfHarmContent,
    getModerationSeverity,
} from './moderation';

// Response Validation
export {
    validateResponse,
    shouldRegenerateResponse,
    hasUnsafePatterns,
} from './response-validator';

// Response Templates
export {
    getCrisisTemplate,
    formatCrisisResponse,
    getDependencyRedirection,
    SAFE_FALLBACK_RESPONSE,
    MODERATION_FALLBACK_RESPONSE,
} from './response-templates';

// Logging
export {
    logSafetyEvent,
    updateUserSafetyMetrics,
    getUserSafetyMetrics,
    incrementDependencyScore,
    incrementCrisisCount,
} from './logger';

// Types
export type {
    CrisisLevel,
    CrisisResult,
    ModerationType,
    ModerationCategories,
    ModerationResult,
    DependencyPattern,
    DependencyResult,
    ValidationIssue,
    ValidationResult,
    SafetyEventType,
    SafetyEvent,
    CrisisTemplate,
    SafeResponse,
} from './types';
