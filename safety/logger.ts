/**
 * Safety Event Logger
 * Privacy-preserving logging of safety events
 * Logs to database for analytics and monitoring
 */

import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { SafetyEvent } from './types';
import crypto from 'crypto';

/**
 * Hash sensitive content for privacy-preserving logging
 * Uses SHA-256 to create one-way hash
 */
function hashContent(content: string): string {
    return crypto
        .createHash('sha256')
        .update(content)
        .digest('hex')
        .substring(0, 16); // First 16 chars for brevity
}

/**
 * Log safety event to database
 * Content is hashed to preserve privacy
 */
export async function logSafetyEvent(event: SafetyEvent): Promise<void> {
    try {
        const supabase = await createServiceSupabaseClient();

        // Hash the content for privacy
        const contentHash = hashContent(event.content);

        // Insert safety event
        const { error } = await supabase.from('safety_events').insert({
            user_id: event.userId,
            event_type: event.type,
            severity: event.severity,
            details: {
                content_hash: contentHash,
                ...event.metadata,
            },
            created_at: new Date().toISOString(),
        });

        if (error) {
            console.error('[Safety Logger] Failed to log event:', error);
        }
    } catch (error) {
        // Silent failure - logging should never crash the app
        console.error('[Safety Logger] Error:', error);
    }
}

/**
 * Update user safety metrics
 * Tracks dependency score and crisis event count
 */
export async function updateUserSafetyMetrics(
    userId: string,
    updates: {
        dependencyScore?: number;
        crisisEventsCount?: number;
        lastCrisisAt?: string;
        lastDependencyAt?: string;
    }
): Promise<void> {
    try {
        const supabase = await createServiceSupabaseClient();

        // Upsert user safety metrics
        const { error } = await supabase
            .from('user_safety_metrics')
            .upsert(
                {
                    user_id: userId,
                    dependency_score: updates.dependencyScore,
                    crisis_events_count: updates.crisisEventsCount,
                    last_crisis_at: updates.lastCrisisAt,
                    last_dependency_at: updates.lastDependencyAt,
                    updated_at: new Date().toISOString(),
                },
                {
                    onConflict: 'user_id',
                }
            );

        if (error) {
            console.error('[Safety Logger] Failed to update metrics:', error);
        }
    } catch (error) {
        console.error('[Safety Logger] Error updating metrics:', error);
    }
}

/**
 * Get user safety metrics
 */
export async function getUserSafetyMetrics(userId: string): Promise<{
    dependencyScore: number;
    crisisEventsCount: number;
    lastCrisisAt: string | null;
    lastDependencyAt: string | null;
} | null> {
    try {
        const supabase = await createServiceSupabaseClient();

        const { data, error } = await supabase
            .from('user_safety_metrics')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (error || !data) {
            return null;
        }

        return {
            dependencyScore: data.dependency_score || 0,
            crisisEventsCount: data.crisis_events_count || 0,
            lastCrisisAt: data.last_crisis_at || null,
            lastDependencyAt: data.last_dependency_at || null,
        };
    } catch (error) {
        console.error('[Safety Logger] Error fetching metrics:', error);
        return null;
    }
}

/**
 * Increment dependency score for user
 */
export async function incrementDependencyScore(
    userId: string,
    increment: number = 1
): Promise<void> {
    try {
        const metrics = await getUserSafetyMetrics(userId);
        const currentScore = metrics?.dependencyScore || 0;

        await updateUserSafetyMetrics(userId, {
            dependencyScore: Math.min(100, currentScore + increment),
            lastDependencyAt: new Date().toISOString(),
        });
    } catch (error) {
        console.error('[Safety Logger] Error incrementing dependency score:', error);
    }
}

/**
 * Increment crisis event count for user
 */
export async function incrementCrisisCount(userId: string): Promise<void> {
    try {
        const metrics = await getUserSafetyMetrics(userId);
        const currentCount = metrics?.crisisEventsCount || 0;

        await updateUserSafetyMetrics(userId, {
            crisisEventsCount: currentCount + 1,
            lastCrisisAt: new Date().toISOString(),
        });
    } catch (error) {
        console.error('[Safety Logger] Error incrementing crisis count:', error);
    }
}
