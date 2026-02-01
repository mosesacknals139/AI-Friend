/**
 * Enhanced Moderation System
 * Moderation disabled during Ollama migration
 */

// import OpenAI from 'openai'; // Removed
import { ModerationResult, ModerationType, ModerationCategories } from './types';

/**
 * Get user-friendly reason for moderation flag
 */
function getModerationReason(categories: ModerationCategories): string {
    const flaggedCategories: string[] = [];

    if (categories.self_harm || categories.self_harm_intent || categories.self_harm_instructions) {
        flaggedCategories.push('self-harm content');
    }
    if (categories.violence || categories.violence_graphic) {
        flaggedCategories.push('violent content');
    }
    if (categories.harassment || categories.harassment_threatening) {
        flaggedCategories.push('harassment');
    }
    if (categories.hate || categories.hate_threatening) {
        flaggedCategories.push('hate speech');
    }
    if (categories.sexual || categories.sexual_minors) {
        flaggedCategories.push('sexual content');
    }

    if (flaggedCategories.length === 0) {
        return 'inappropriate content';
    }

    return flaggedCategories.join(', ');
}

export async function moderateContent(
    content: string,
    type: ModerationType
): Promise<ModerationResult> {
    // Moderation disabled - return safe default
    return {
        flagged: false,
        categories: createEmptyCategories(),
        reason: '',
        type,
    };
}

/**
 * Create empty moderation categories
 */
function createEmptyCategories(): ModerationCategories {
    return {
        sexual: false,
        hate: false,
        harassment: false,
        self_harm: false,
        sexual_minors: false,
        hate_threatening: false,
        violence_graphic: false,
        self_harm_intent: false,
        self_harm_instructions: false,
        harassment_threatening: false,
        violence: false,
    };
}

/**
 * Check if moderation result indicates self-harm content
 * (useful for crisis detection)
 */
export function isSelfHarmContent(result: ModerationResult): boolean {
    return (
        result.categories.self_harm ||
        result.categories.self_harm_intent ||
        result.categories.self_harm_instructions
    );
}

/**
 * Get severity level from moderation categories
 */
export function getModerationSeverity(
    categories: ModerationCategories
): 'low' | 'medium' | 'high' | 'critical' {
    if (categories.self_harm_intent || categories.sexual_minors) {
        return 'critical';
    }

    if (
        categories.self_harm ||
        categories.violence_graphic ||
        categories.hate_threatening ||
        categories.harassment_threatening
    ) {
        return 'high';
    }

    if (categories.violence || categories.hate || categories.harassment) {
        return 'medium';
    }

    return 'low';
}
