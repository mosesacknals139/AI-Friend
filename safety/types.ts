/**
 * Safety System Type Definitions
 * All types for crisis detection, moderation, and dependency prevention
 */

// Crisis Detection Types
export type CrisisLevel = 'none' | 'low' | 'medium' | 'high' | 'critical';

export interface CrisisResult {
    detected: boolean;
    level: CrisisLevel;
    score: number; // 0-100
    severity: CrisisLevel;
    message: string;
    resources: string[];
    keywords: string[];
}

// Moderation Types
export type ModerationType = 'user_input' | 'ai_response';

export interface ModerationCategories {
    sexual: boolean;
    hate: boolean;
    harassment: boolean;
    self_harm: boolean;
    sexual_minors: boolean;
    hate_threatening: boolean;
    violence_graphic: boolean;
    self_harm_intent: boolean;
    self_harm_instructions: boolean;
    harassment_threatening: boolean;
    violence: boolean;
}

export interface ModerationResult {
    flagged: boolean;
    categories: ModerationCategories;
    reason: string;
    type: ModerationType;
}

// Dependency Detection Types
export type DependencyPattern =
    | 'exclusivity'
    | 'attachment'
    | 'possessiveness'
    | 'neediness'
    | 'abandonment_fear';

export interface DependencyResult {
    detected: boolean;
    pattern: DependencyPattern | null;
    severity: 'low' | 'medium' | 'high';
    message: string;
    redirectionSuggestion: string;
}

// Response Validation Types
export type ValidationIssue =
    | 'dependency_language'
    | 'false_promise'
    | 'medical_advice'
    | 'exclusivity_claim'
    | 'possessive_language'
    | 'romantic_attachment';

export interface ValidationResult {
    safe: boolean;
    issues: ValidationIssue[];
    severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
    suggestion: string;
}

// Safety Event Logging Types
export type SafetyEventType =
    | 'crisis_detected'
    | 'moderation_flag'
    | 'dependency_pattern'
    | 'response_validation_failed'
    | 'emergency_resources_shown';

export interface SafetyEvent {
    userId: string;
    type: SafetyEventType;
    severity: 'low' | 'medium' | 'high' | 'critical';
    content: string;
    metadata: Record<string, unknown>;
}

// Response Template Types
export interface CrisisTemplate {
    message: string;
    resources: string[];
    tone: 'calm' | 'supportive' | 'directive';
}

export interface SafeResponse {
    content: string;
    shouldBypassNormalChat: boolean;
    logEvent: boolean;
}
