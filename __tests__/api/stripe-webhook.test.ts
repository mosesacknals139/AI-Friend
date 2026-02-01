/**
 * Tests for Stripe webhook handler
 * Tests all webhook events with mocked Stripe data
 */

import { POST } from '@/app/api/stripe/webhook/route';
import { NextRequest } from 'next/server';

// Helper to avoid NextRequest constructor issues in test environment
const createMockRequest = (body: any, headers: Record<string, string> = { 'stripe-signature': 'test-signature' }) => {
    return {
        method: 'POST',
        headers: new Headers(headers),
        json: async () => body,
        text: async () => JSON.stringify(body),
        url: 'http://localhost:3000/api/stripe/webhook',
    } as unknown as NextRequest;
};

// Mock dependencies
// Mock dependencies
const mockSupabaseClient: any = {
    single: jest.fn(),
};
// Add chainable methods that return self
mockSupabaseClient.from = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.select = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.eq = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.update = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.upsert = jest.fn(() => mockSupabaseClient);
mockSupabaseClient.insert = jest.fn(() => mockSupabaseClient);

jest.mock('@/lib/supabase/server', () => ({
    createServiceSupabaseClient: jest.fn(() => Promise.resolve(mockSupabaseClient)),
}));

jest.mock('@/server/stripe', () => ({
    constructWebhookEvent: jest.fn((body) => {
        // Parse the body to return the mocked event
        return JSON.parse(body);
    }),
}));

describe('Stripe Webhook Handler', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Suppress console.log and console.error during tests
        jest.spyOn(console, 'log').mockImplementation();
        jest.spyOn(console, 'error').mockImplementation();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('checkout.session.completed', () => {
        it('should create subscription on successful checkout', async () => {
            const event = {
                type: 'checkout.session.completed',
                data: {
                    object: {
                        customer: 'cus_123',
                        subscription: 'sub_123',
                        metadata: {
                            user_id: 'user-123',
                        },
                    },
                },
            };

            const request = createMockRequest(event);

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.received).toBe(true);
            expect(mockSupabaseClient.upsert).toHaveBeenCalledWith(
                expect.objectContaining({
                    user_id: 'user-123',
                    stripe_customer_id: 'cus_123',
                    stripe_subscription_id: 'sub_123',
                    plan: 'pro',
                    status: 'active',
                }),
                { onConflict: 'user_id' }
            );
        });
    });

    describe('customer.subscription.updated', () => {
        it('should update subscription metadata', async () => {
            mockSupabaseClient.single
                .mockResolvedValueOnce({ data: null })
                .mockResolvedValueOnce({
                    data: { user_id: 'user-123' },
                });

            const event = {
                type: 'customer.subscription.updated',
                data: {
                    object: {
                        id: 'sub_123',
                        customer: 'cus_123',
                        status: 'active',
                        current_period_end: 1735689600, // 2025-01-01 00:00:00 UTC
                        cancel_at_period_end: false,
                    },
                },
            };

            const request = createMockRequest(event);

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.received).toBe(true);
            expect(mockSupabaseClient.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 'active',
                    plan: 'pro',
                    stripe_subscription_id: 'sub_123',
                    cancel_at_period_end: false,
                })
            );
        });

        it('should handle subscription cancellation', async () => {
            mockSupabaseClient.single
                .mockResolvedValueOnce({ data: null })
                .mockResolvedValueOnce({
                    data: { user_id: 'user-123' },
                });

            const event = {
                type: 'customer.subscription.updated',
                data: {
                    object: {
                        id: 'sub_123',
                        customer: 'cus_123',
                        status: 'canceled',
                        current_period_end: 1735689600,
                        cancel_at_period_end: true,
                    },
                },
            };

            const request = createMockRequest(event);

            await POST(request);

            expect(mockSupabaseClient.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 'canceled',
                    plan: 'free',
                })
            );
        });
    });

    describe('customer.subscription.deleted', () => {
        it('should reset subscription to free plan', async () => {
            mockSupabaseClient.single
                .mockResolvedValueOnce({ data: null })
                .mockResolvedValueOnce({
                    data: { user_id: 'user-123' },
                });

            const event = {
                type: 'customer.subscription.deleted',
                data: {
                    object: {
                        customer: 'cus_123',
                    },
                },
            };

            const request = createMockRequest(event);

            const response = await POST(request);

            expect(response.status).toBe(200);
            expect(mockSupabaseClient.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    plan: 'free',
                    status: 'canceled',
                    stripe_subscription_id: null,
                    current_period_end: null,
                    cancel_at_period_end: false,
                })
            );
        });
    });

    describe('invoice.payment_succeeded', () => {
        it('should update subscription on successful payment', async () => {
            mockSupabaseClient.single
                .mockResolvedValueOnce({ data: null })
                .mockResolvedValueOnce({
                    data: { user_id: 'user-123' },
                });

            const event = {
                type: 'invoice.payment_succeeded',
                data: {
                    object: {
                        customer: 'cus_123',
                        subscription: 'sub_123',
                        period_end: 1735689600,
                    },
                },
            };

            const request = createMockRequest(event);

            const response = await POST(request);

            expect(response.status).toBe(200);
            expect(mockSupabaseClient.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 'active',
                    plan: 'pro',
                })
            );
        });
    });

    describe('invoice.payment_failed', () => {
        it('should log payment failure without immediate action', async () => {
            const event = {
                type: 'invoice.payment_failed',
                data: {
                    object: {
                        customer: 'cus_123',
                    },
                },
            };

            const request = createMockRequest(event);

            const response = await POST(request);

            expect(response.status).toBe(200);
            expect(console.error).toHaveBeenCalledWith(
                expect.stringContaining('Payment failed'),
                expect.anything()
            );
            // Should not update subscription immediately
            expect(mockSupabaseClient.update).not.toHaveBeenCalled();
        });
    });

    describe('Error Handling', () => {
        it('should handle invalid signature', async () => {
            const { constructWebhookEvent } = require('@/server/stripe');
            constructWebhookEvent.mockImplementationOnce(() => {
                throw new Error('Invalid signature');
            });

            const request = createMockRequest({ type: 'test' }, { 'stripe-signature': 'invalid-signature' });

            const response = await POST(request);

            expect(response.status).toBe(400);
            expect(await response.json()).toEqual({ error: 'Invalid signature' });
        });

        it('should handle database errors gracefully', async () => {
            mockSupabaseClient.single.mockRejectedValueOnce(new Error('Database error'));

            const event = {
                type: 'customer.subscription.updated',
                data: {
                    object: {
                        customer: 'cus_123',
                        status: 'active',
                        current_period_end: 1735689600,
                        cancel_at_period_end: false,
                    },
                },
            };

            const request = createMockRequest(event);

            const response = await POST(request);

            // Should return 200 to prevent Stripe retries
            expect(response.status).toBe(200);
            expect(console.error).toHaveBeenCalled();
        });
    });
});
