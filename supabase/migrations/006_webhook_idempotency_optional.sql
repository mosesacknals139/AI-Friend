-- Optional: Webhook Events Table for Idempotency
-- This table tracks processed webhook events to prevent duplicate processing
-- 
-- NOTE: This is OPTIONAL. The webhook handler will work without this table.
-- If this table doesn't exist, idempotency checks are skipped (best-effort).

CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_webhook_events_stripe_event_id 
ON public.webhook_events(stripe_event_id);

-- Index for cleanup queries (optional - for removing old events)
CREATE INDEX IF NOT EXISTS idx_webhook_events_created_at 
ON public.webhook_events(created_at);

-- RLS (optional - webhooks use service role)
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- Comments
COMMENT ON TABLE public.webhook_events IS 'Tracks processed Stripe webhook events for idempotency protection';
COMMENT ON COLUMN public.webhook_events.stripe_event_id IS 'Stripe event ID (evt_...)';
COMMENT ON COLUMN public.webhook_events.event_type IS 'Stripe event type (e.g. checkout.session.completed)';
COMMENT ON COLUMN public.webhook_events.processed_at IS 'When the event was successfully processed';

-- Optional: Cleanup function to remove old events (keep last 30 days)
-- Run this periodically via cron or manually
-- DELETE FROM public.webhook_events WHERE created_at < NOW() - INTERVAL '30 days';
