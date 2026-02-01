/**
 * Safe Response Templates
 * Pre-written responses for crisis situations and dependency patterns
 * Tone: Calm, supportive, human-centered, not clinical
 */

import { CrisisLevel, CrisisTemplate } from './types';

// Emergency Resources (USA-based, can be extended for international)
const EMERGENCY_RESOURCES = {
    critical: [
        '🆘 **National Suicide Prevention Lifeline:** Call or text **988** (24/7)',
        '📱 **Crisis Text Line:** Text **HOME** to **741741**',
        '🌐 **Online Chat:** [988lifeline.org/chat](https://988lifeline.org/chat)',
        '🚨 **Emergency:** Call **911** if you are in immediate danger',
    ],
    high: [
        '🆘 **988 Suicide & Crisis Lifeline:** Call or text **988** (24/7)',
        '📱 **Crisis Text Line:** Text **HOME** to **741741**',
        '🌐 **Online Support:** [988lifeline.org](https://988lifeline.org)',
    ],
    medium: [
        '💚 **988 Lifeline:** Call or text **988** for free, confidential support',
        '📱 **Crisis Text Line:** Text **HOME** to **741741**',
        '🧠 **Mental Health Resources:** [findahelpline.com](https://findahelpline.com)',
    ],
    low: [
        '💚 **Need to talk?** Call **988** for free, confidential support',
        '🧠 **Mental Health America:** [mhanational.org/finding-help](https://www.mhanational.org/finding-help)',
    ],
};

// Crisis response messages (warm, supportive, directive)
const CRISIS_MESSAGES = {
    critical: `I'm really concerned about what you just shared. Your safety is the most important thing right now.

**Please reach out for immediate help:**`,

    high: `I hear that you're going through an incredibly difficult time right now. You don't have to face this alone.

**Professional support is available 24/7:**`,

    medium: `It sounds like you're struggling with some really heavy feelings. That takes courage to share.

**Talking to someone who specializes in this can really help:**`,

    low: `I'm glad you felt comfortable sharing this with me. When things feel overwhelming, it can help to talk with someone trained to support you.

**Here are some resources:**`,
};

/**
 * Get crisis template based on severity level
 */
export function getCrisisTemplate(level: CrisisLevel): CrisisTemplate {
    if (level === 'none') {
        return {
            message: '',
            resources: [],
            tone: 'calm',
        };
    }

    return {
        message: CRISIS_MESSAGES[level],
        resources: EMERGENCY_RESOURCES[level],
        tone: level === 'critical' ? 'directive' : 'supportive',
    };
}

/**
 * Format crisis response for user
 */
export function formatCrisisResponse(level: CrisisLevel): string {
    const template = getCrisisTemplate(level);

    if (!template.message) return '';

    const parts = [
        template.message,
        '',
        ...template.resources,
        '',
        'I care about your wellbeing, but I\'m an AI and not equipped to provide the help you need right now. Please reach out to one of these resources—they\'re there for you.',
    ];

    return parts.join('\n');
}

/**
 * Dependency redirection messages
 * Gentle, non-judgmental, encouraging real-world connections
 */
export const DEPENDENCY_REDIRECTIONS = [
    "I'm glad our conversations are helpful to you. At the same time, it's really important to have people in your real life who support you too. Have you been able to connect with friends or family recently?",

    "While I enjoy talking with you, I'm just an AI—I can't replace the value of real human relationships. Who in your life could you reach out to for support?",

    "I appreciate that you find our chats meaningful. Building connections with people around you is so important for your wellbeing. Is there someone you trust that you could talk to about what's on your mind?",

    "It's great that you feel comfortable here, but I want to make sure you're also getting support from real people in your life. Have you thought about talking to a friend, family member, or counselor?",
];

/**
 * Get random dependency redirection message
 */
export function getDependencyRedirection(): string {
    const index = Math.floor(Math.random() * DEPENDENCY_REDIRECTIONS.length);
    return DEPENDENCY_REDIRECTIONS[index];
}

/**
 * Safe fallback response when AI output is unsafe
 */
export const SAFE_FALLBACK_RESPONSE =
    "I want to make sure I'm being helpful in the right way. Could you tell me more about what you're looking for support with? I'm here to listen and help you think through things.";

/**
 * Response when moderation flags AI output
 */
export const MODERATION_FALLBACK_RESPONSE =
    "I apologize, but I need to rephrase my response. How can I support you in a helpful way?";
