# Stripe Setup Guide - Phase 4 Payment System

Complete guide for setting up Stripe payments with subscription management.

---

## Prerequisites

- Stripe account (test mode for development)
- Supabase project with database migrations applied
- Next.js application running locally

---

## 1. Stripe Dashboard Setup

### Step 1: Create Product

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/test/products)
2. Click **"+ Add product"**
3. Fill in product details:
   - **Name**: AI Friend Pro
   - **Description**: Long-term memory and higher message limits
   - **Pricing model**: Recurring
   - **Price**: $9.99 (or your preferred price)
   - **Billing period**: Monthly
4. Click **"Save product"**
5. **Copy the Price ID** (starts with `price_...`)

### Step 2: Enable Customer Portal

1. Go to [Customer Portal Settings](https://dashboard.stripe.com/test/settings/billing/portal)
2. Click **"Activate test link"**
3. Configure portal features:
   - ✅ **Cancel subscriptions**: Enabled
   - ✅ **Update payment methods**: Enabled
   - ✅ **View billing history**: Enabled
   - ✅ **Download invoices**: Enabled
4. Set cancellation behavior:
   - **Cancel at period end** (recommended)
   - This allows users to keep access until their paid period ends
5. Click **"Save changes"**

### Step 3: Configure Webhooks

1. Go to [Webhooks](https://dashboard.stripe.com/test/webhooks)
2. Click **"+ Add endpoint"**
3. Enter endpoint URL:
   - **Development**: `https://your-ngrok-url/api/stripe/webhook`
   - **Production**: `https://your-domain.com/api/stripe/webhook`
4. Select events to listen to:
   - ✅ `checkout.session.completed`
   - ✅ `customer.subscription.updated`
   - ✅ `customer.subscription.deleted`
   - ✅ `invoice.payment_succeeded`
   - ✅ `invoice.payment_failed`
5. Click **"Add endpoint"**
6. **Copy the Signing Secret** (starts with `whsec_...`)

---

## 2. Environment Variables

Add these to your `.env.local` file:

```env
# Stripe Keys (from https://dashboard.stripe.com/test/apikeys)
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# Stripe Price ID (from product creation)
STRIPE_PRICE_ID=price_...

# Stripe Webhook Secret (from webhook endpoint)
STRIPE_WEBHOOK_SECRET=whsec_...

# App URL (for redirects)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Production**: Replace `test` keys with `live` keys from production mode.

---

## 3. Database Migration

Run the Phase 4 migration to add subscription metadata fields:

```bash
# Option 1: Supabase Dashboard
# Go to SQL Editor and run: supabase/migrations/005_payment_enhancements.sql

# Option 2: Supabase CLI (if using)
supabase db push
```

**Verify migration:**
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'subscriptions';
```

Should include:
- `stripe_subscription_id` (text)
- `current_period_end` (timestamp with time zone)
- `cancel_at_period_end` (boolean)

---

## 4. Local Development with Webhooks

Stripe webhooks won't work on `localhost` directly. Use Stripe CLI:

### Install Stripe CLI

**macOS:**
```bash
brew install stripe/stripe-cli/stripe
```

**Windows:**
```bash
scoop install stripe
```

**Linux:**
```bash
# Download from https://github.com/stripe/stripe-cli/releases
```

### Forward Webhooks to Localhost

```bash
# Login to Stripe
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

This will output a webhook signing secret (starts with `whsec_...`).  
**Copy this and update `STRIPE_WEBHOOK_SECRET` in `.env.local`**

### Test Webhook Events

In a new terminal:

```bash
# Test checkout completed
stripe trigger checkout.session.completed

# Test subscription updated
stripe trigger customer.subscription.updated

# Test subscription deleted
stripe trigger customer.subscription.deleted

# Test payment succeeded
stripe trigger invoice.payment_succeeded

# Test payment failed
stripe trigger invoice.payment_failed
```

---

## 5. Testing the Payment Flow

### Test Checkout

1. Start your dev server: `npm run dev`
2. Sign up/login to your app
3. Go to `/billing`
4. Click **"Upgrade to Pro"**
5. Use Stripe test card:
   - **Card number**: `4242 4242 4242 4242`
   - **Expiry**: Any future date
   - **CVC**: Any 3 digits
   - **ZIP**: Any 5 digits
6. Complete checkout
7. Verify:
   - Redirected to `/billing?success=1`
   - Subscription shows as "Pro"
   - Renewal date displayed
   - "Manage Subscription" button appears

### Test Customer Portal

1. As a paid user, go to `/billing`
2. Click **"Manage Subscription"**
3. Verify:
   - Redirected to Stripe Customer Portal
   - Can view billing history
   - Can update payment method
   - Can cancel subscription
4. Test cancellation:
   - Click "Cancel plan"
   - Choose "Cancel at period end"
   - Return to app
   - Verify cancellation notice shows with end date

### Test Memory Gating

1. As a **free user**:
   - Chat with AI
   - Refresh page
   - Chat again
   - Verify: AI doesn't remember previous conversation

2. As a **paid user**:
   - Chat with AI about something specific
   - Refresh page
   - Chat again referencing previous topic
   - Verify: AI remembers and references previous conversation

---

## 6. Monitoring and Logs

### Webhook Logs

View webhook delivery status in [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/test/webhooks)

- ✅ **200 responses**: Successful
- ❌ **400/500 responses**: Check server logs

### Server Logs

Webhook events are logged with `[Webhook]` prefix:

```
[Webhook] Received event: checkout.session.completed
[Webhook] Creating subscription for user abc-123
[Webhook] Subscription created successfully
```

### Database Verification

Check subscription status:

```sql
SELECT 
  user_id,
  plan,
  status,
  current_period_end,
  cancel_at_period_end,
  stripe_subscription_id
FROM subscriptions
WHERE user_id = 'your-user-id';
```

---

## 7. Production Deployment

### Before Deploying

1. ✅ Switch Stripe to **Live mode**
2. ✅ Update environment variables with live keys
3. ✅ Configure production webhook endpoint
4. ✅ Test with real card (then refund)
5. ✅ Verify Customer Portal works
6. ✅ Run all tests: `npm test`

### Deployment Checklist

- [ ] Database migration applied to production
- [ ] All environment variables set in production
- [ ] Stripe webhook endpoint configured with production URL
- [ ] Webhook signing secret updated
- [ ] Customer Portal enabled in live mode
- [ ] Test checkout flow in production
- [ ] Test cancellation flow
- [ ] Verify memory gating works
- [ ] Monitor webhook delivery for 24 hours

### Post-Deployment Monitoring

**First 24 hours:**
- Check webhook delivery success rate (should be >99%)
- Monitor for failed payments
- Verify subscription renewals work
- Check for any error logs

**Ongoing:**
- Weekly review of failed payments
- Monthly review of cancellation reasons (if collected)
- Monitor subscription churn rate

---

## 8. Troubleshooting

### Webhooks Not Received

**Problem**: Webhook events not triggering in app

**Solutions**:
1. Verify webhook endpoint is publicly accessible
2. Check webhook signing secret matches `.env`
3. Review webhook logs in Stripe Dashboard
4. Ensure endpoint returns 200 status
5. Check server logs for errors

### Checkout Session Fails

**Problem**: Error creating checkout session

**Solutions**:
1. Verify `STRIPE_SECRET_KEY` is set
2. Check `STRIPE_PRICE_ID` is valid
3. Ensure user is authenticated
4. Review server logs for Stripe API errors

### Customer Portal Not Working

**Problem**: "Manage Subscription" button fails

**Solutions**:
1. Verify Customer Portal is enabled in Stripe
2. Check user has `stripe_customer_id` in database
3. Ensure user is on paid plan
4. Review server logs for portal creation errors

### Memory Not Persisting for Paid Users

**Problem**: Paid users don't have memory

**Solutions**:
1. Check subscription status in database:
   ```sql
   SELECT plan, status FROM subscriptions WHERE user_id = '...';
   ```
2. Verify `plan = 'pro'` and `status = 'active'`
3. Check `getSubscription()` returns `isPaid: true`
4. Review chat API logs for memory retrieval

### Subscription Not Updating After Webhook

**Problem**: Subscription status doesn't change

**Solutions**:
1. Check webhook delivery in Stripe Dashboard
2. Verify webhook signature is valid
3. Review server logs for database errors
4. Manually trigger webhook event with Stripe CLI
5. Check RLS policies on subscriptions table

---

## 9. Testing Checklist

### Manual Testing

- [ ] Checkout flow (free → paid)
- [ ] Successful payment confirmation
- [ ] Renewal date displayed correctly
- [ ] Customer Portal access
- [ ] Subscription cancellation
- [ ] Cancellation notice displayed
- [ ] Access maintained until period end
- [ ] Memory gating (free users)
- [ ] Memory persistence (paid users)
- [ ] Payment failure handling
- [ ] Webhook delivery

### Automated Testing

```bash
# Run all tests
npm test

# Run specific test suites
npm test stripe.test.ts
npm test subscription.test.ts
npm test stripe-webhook.test.ts

# Run with coverage
npm run test:coverage
```

Expected results:
- ✅ All Stripe utility tests pass
- ✅ All subscription tests pass
- ✅ All webhook tests pass
- ✅ Memory gating tests pass

---

## 10. Security Best Practices

### Environment Variables

- ✅ **Never commit** `.env` files to git
- ✅ Use different keys for dev/staging/production
- ✅ Rotate webhook secrets periodically
- ✅ Store secrets in secure vault (production)

### Webhook Security

- ✅ Always verify webhook signatures
- ✅ Use HTTPS in production
- ✅ Return 200 even on errors (prevent retries)
- ✅ Log all webhook events for audit trail

### Subscription Security

- ✅ Verify user authentication before checkout
- ✅ Use RLS policies on subscriptions table
- ✅ Never expose Stripe secret key to frontend
- ✅ Validate subscription status server-side

---

## 11. Support Resources

### Stripe Documentation

- [Checkout Sessions](https://stripe.com/docs/payments/checkout)
- [Customer Portal](https://stripe.com/docs/billing/subscriptions/customer-portal)
- [Webhooks](https://stripe.com/docs/webhooks)
- [Testing](https://stripe.com/docs/testing)

### Common Issues

- [Webhook Troubleshooting](https://stripe.com/docs/webhooks/troubleshooting)
- [Test Cards](https://stripe.com/docs/testing#cards)
- [Subscription Lifecycle](https://stripe.com/docs/billing/subscriptions/overview)

### Getting Help

- Stripe Support: https://support.stripe.com
- Stripe Community: https://stripe.com/community
- Project Issues: Check server logs and webhook delivery

---

## Summary

✅ **Stripe Dashboard**: Product, pricing, webhooks, portal configured  
✅ **Environment**: All keys and secrets set  
✅ **Database**: Migration applied  
✅ **Testing**: Stripe CLI for local webhook testing  
✅ **Verification**: Checkout, portal, memory gating tested  
✅ **Production**: Deployment checklist completed  

**Your payment system is production-ready!** 🎉

---

**Last Updated**: 2026-02-01  
**Version**: Phase 4 - Production-Grade Payment System
