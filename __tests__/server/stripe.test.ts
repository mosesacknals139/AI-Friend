/**
 * Tests for Stripe utilities
 */

import { createCheckoutSession, createCustomerPortalSession } from '@/server/stripe';

// Shared mocks
const mockCheckoutCreate = jest.fn().mockResolvedValue({
    url: 'https://checkout.stripe.com/test-session',
});
const mockPortalCreate = jest.fn().mockResolvedValue({
    url: 'https://billing.stripe.com/test-portal',
});

// Mock Stripe
jest.mock('stripe', () => {
    return jest.fn().mockImplementation(() => ({
        checkout: {
            sessions: {
                create: mockCheckoutCreate,
            },
        },
        billingPortal: {
            sessions: {
                create: mockPortalCreate,
            },
        },
        webhooks: {
            constructEvent: jest.fn(),
        },
        subscriptions: {
            retrieve: jest.fn(),
        },
    }));
});

describe('Stripe Utilities', () => {
    beforeEach(() => {
        // Set required environment variables
        process.env.STRIPE_SECRET_KEY = 'sk_test_123';
        process.env.STRIPE_PRICE_ID = 'price_123';
        process.env.STRIPE_WEBHOOK_SECRET = 'whsec_123';
    });

    describe('createCheckoutSession', () => {
        it('should create a checkout session successfully', async () => {
            const url = await createCheckoutSession(
                'user-123',
                'test@example.com',
                'https://example.com/success',
                'https://example.com/cancel'
            );

            expect(url).toBe('https://checkout.stripe.com/test-session');
        });

        it('should include user metadata in session', async () => {
            const Stripe = require('stripe');
            const stripeMock = new Stripe();

            await createCheckoutSession(
                'user-123',
                'test@example.com',
                'https://example.com/success',
                'https://example.com/cancel'
            );

            expect(stripeMock.checkout.sessions.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    metadata: { user_id: 'user-123' },
                    customer_email: 'test@example.com',
                })
            );
        });
    });

    describe('createCustomerPortalSession', () => {
        it('should create a portal session successfully', async () => {
            const url = await createCustomerPortalSession(
                'cus_123',
                'https://example.com/billing'
            );

            expect(url).toBe('https://billing.stripe.com/test-portal');
        });

        it('should handle errors gracefully', async () => {
            const Stripe = require('stripe');
            const stripeMock = new Stripe();
            stripeMock.billingPortal.sessions.create.mockRejectedValueOnce(
                new Error('Stripe error')
            );

            await expect(
                createCustomerPortalSession('cus_123', 'https://example.com/billing')
            ).rejects.toThrow('Failed to create portal session');
        });
    });
});
