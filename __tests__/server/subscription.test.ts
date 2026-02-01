/**
 * Tests for subscription utilities
 */

import { getSubscription, getSubscriptionDetails } from '@/server/subscription';

// Mock Supabase
const mockSupabaseClient: any = {
    single: jest.fn(),
};
// Add chainable methods
mockSupabaseClient.from = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.select = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.eq = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.update = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.upsert = jest.fn(() => mockSupabaseClient);

jest.mock('@/lib/supabase/server', () => ({
    createServiceSupabaseClient: jest.fn(() => Promise.resolve(mockSupabaseClient)),
}));

describe('Subscription Utilities', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getSubscription', () => {
        it('should return subscription for paid user', async () => {
            mockSupabaseClient.single.mockResolvedValueOnce({
                data: {
                    plan: 'pro',
                    status: 'active',
                },
            });

            const result = await getSubscription('user-123');

            expect(result).toEqual({
                plan: 'pro',
                status: 'active',
                isPaid: true,
            });
        });

        it('should return free plan for user without subscription', async () => {
            mockSupabaseClient.single.mockResolvedValueOnce({
                data: null,
            });

            const result = await getSubscription('user-123');

            expect(result).toEqual({
                plan: 'free',
                status: 'active',
                isPaid: false,
            });
        });

        it('should mark canceled subscriptions as not paid', async () => {
            mockSupabaseClient.single.mockResolvedValueOnce({
                data: {
                    plan: 'pro',
                    status: 'canceled',
                },
            });

            const result = await getSubscription('user-123');

            expect(result.isPaid).toBe(false);
        });
    });

    describe('getSubscriptionDetails', () => {
        it('should return full subscription details', async () => {
            mockSupabaseClient.single.mockResolvedValueOnce({
                data: {
                    user_id: 'user-123',
                    stripe_customer_id: 'cus_123',
                    stripe_subscription_id: 'sub_123',
                    plan: 'pro',
                    status: 'active',
                    current_period_end: '2026-03-01T00:00:00Z',
                    cancel_at_period_end: false,
                },
            });

            const result = await getSubscriptionDetails('user-123');

            expect(result).toEqual({
                user_id: 'user-123',
                stripe_customer_id: 'cus_123',
                stripe_subscription_id: 'sub_123',
                plan: 'pro',
                status: 'active',
                current_period_end: '2026-03-01T00:00:00Z',
                cancel_at_period_end: false,
                isPaid: true,
            });
        });

        it('should handle cancellation status correctly', async () => {
            mockSupabaseClient.single.mockResolvedValueOnce({
                data: {
                    user_id: 'user-123',
                    stripe_customer_id: 'cus_123',
                    stripe_subscription_id: 'sub_123',
                    plan: 'pro',
                    status: 'active',
                    current_period_end: '2026-03-01T00:00:00Z',
                    cancel_at_period_end: true,
                },
            });

            const result = await getSubscriptionDetails('user-123');

            expect(result.cancel_at_period_end).toBe(true);
            expect(result.isPaid).toBe(true); // Still paid until period end
        });
    });

    describe('Memory Gating Logic', () => {
        it('should allow memory for paid users', async () => {
            mockSupabaseClient.single.mockResolvedValueOnce({
                data: {
                    plan: 'pro',
                    status: 'active',
                },
            });

            const { isPaid } = await getSubscription('user-123');

            // This simulates the memory gating logic in chat route
            if (isPaid) {
                expect(true).toBe(true); // Memory would be retrieved
            } else {
                fail('Paid user should have memory access');
            }
        });

        it('should block memory for free users', async () => {
            mockSupabaseClient.single.mockResolvedValueOnce({
                data: {
                    plan: 'free',
                    status: 'active',
                },
            });

            const { isPaid } = await getSubscription('user-123');

            // This simulates the memory gating logic in chat route
            if (!isPaid) {
                expect(true).toBe(true); // Memory would NOT be retrieved
            } else {
                fail('Free user should not have memory access');
            }
        });

        it('should block memory for canceled subscriptions', async () => {
            mockSupabaseClient.single.mockResolvedValueOnce({
                data: {
                    plan: 'pro',
                    status: 'canceled',
                },
            });

            const { isPaid } = await getSubscription('user-123');

            expect(isPaid).toBe(false);
        });
    });
});
