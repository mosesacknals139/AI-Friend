-- Phase 4: Payment System Enhancements
-- Adds subscription metadata for better UX and subscription management

-- Add subscription metadata fields
ALTER TABLE public.subscriptions
ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN DEFAULT FALSE;

-- Create index for faster Stripe subscription lookups
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_subscription_id 
ON public.subscriptions(stripe_subscription_id);

-- Add comments for documentation
COMMENT ON COLUMN public.subscriptions.stripe_subscription_id 
IS 'Stripe subscription ID for API calls and subscription management';

COMMENT ON COLUMN public.subscriptions.current_period_end 
IS 'End date of current billing period (for showing renewal date to users)';

COMMENT ON COLUMN public.subscriptions.cancel_at_period_end 
IS 'Whether subscription will cancel at period end (user requested cancellation)';
