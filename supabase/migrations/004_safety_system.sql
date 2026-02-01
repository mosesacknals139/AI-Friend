-- Safety System Database Schema
-- Migration 004: Safety Events and User Metrics
-- Purpose: Track safety events and user safety metrics for monitoring

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- SAFETY EVENTS TABLE
-- ============================================================================
-- Stores all safety-related events (crisis detection, moderation, dependency)
-- Content is hashed for privacy

CREATE TABLE IF NOT EXISTS public.safety_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'crisis_detected',
    'moderation_flag',
    'dependency_pattern',
    'response_validation_failed',
    'emergency_resources_shown'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_safety_events_user_id ON public.safety_events(user_id);
CREATE INDEX IF NOT EXISTS idx_safety_events_type ON public.safety_events(event_type);
CREATE INDEX IF NOT EXISTS idx_safety_events_severity ON public.safety_events(severity);
CREATE INDEX IF NOT EXISTS idx_safety_events_created_at ON public.safety_events(created_at DESC);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_safety_events_user_type ON public.safety_events(user_id, event_type);

-- ============================================================================
-- USER SAFETY METRICS TABLE
-- ============================================================================
-- Aggregated safety metrics per user (privacy-preserving)
-- Tracks dependency scores and crisis event counts

CREATE TABLE IF NOT EXISTS public.user_safety_metrics (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  dependency_score INTEGER NOT NULL DEFAULT 0 CHECK (dependency_score >= 0 AND dependency_score <= 100),
  crisis_events_count INTEGER NOT NULL DEFAULT 0 CHECK (crisis_events_count >= 0),
  last_crisis_at TIMESTAMPTZ,
  last_dependency_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for monitoring queries
CREATE INDEX IF NOT EXISTS idx_user_safety_metrics_dependency ON public.user_safety_metrics(dependency_score DESC);
CREATE INDEX IF NOT EXISTS idx_user_safety_metrics_crisis ON public.user_safety_metrics(crisis_events_count DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on both tables
ALTER TABLE public.safety_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_safety_metrics ENABLE ROW LEVEL SECURITY;

-- Safety events: Only service role can access (admin/monitoring only)
-- Regular users cannot see safety events for privacy
CREATE POLICY "safety_events_service_only" ON public.safety_events
  USING (false); -- No user access, only service role bypasses RLS

-- User safety metrics: Only service role can access
CREATE POLICY "user_safety_metrics_service_only" ON public.user_safety_metrics
  USING (false); -- No user access, only service role bypasses RLS

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to get safety event counts by type for a user
CREATE OR REPLACE FUNCTION get_user_safety_event_counts(target_user_id UUID)
RETURNS TABLE (
  event_type TEXT,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    se.event_type,
    COUNT(*) as count
  FROM public.safety_events se
  WHERE se.user_id = target_user_id
  GROUP BY se.event_type;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get recent high-severity safety events
CREATE OR REPLACE FUNCTION get_recent_critical_events(days INTEGER DEFAULT 7)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  event_type TEXT,
  severity TEXT,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    se.id,
    se.user_id,
    se.event_type,
    se.severity,
    se.created_at
  FROM public.safety_events se
  WHERE 
    se.severity IN ('high', 'critical')
    AND se.created_at >= NOW() - (days || ' days')::INTERVAL
  ORDER BY se.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE public.safety_events IS 'Logs all safety-related events with privacy-preserving content hashing';
COMMENT ON TABLE public.user_safety_metrics IS 'Aggregated safety metrics per user for monitoring and intervention';

COMMENT ON COLUMN public.safety_events.details IS 'JSONB containing content_hash and event-specific metadata';
COMMENT ON COLUMN public.user_safety_metrics.dependency_score IS 'Score from 0-100 indicating emotional dependency level';
COMMENT ON COLUMN public.user_safety_metrics.crisis_events_count IS 'Total number of crisis events detected for this user';

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Run these to verify migration success:

-- 1. Check tables exist
-- SELECT table_name FROM information_schema.tables 
-- WHERE table_schema = 'public' AND table_name IN ('safety_events', 'user_safety_metrics');

-- 2. Check indexes
-- SELECT indexname FROM pg_indexes 
-- WHERE tablename IN ('safety_events', 'user_safety_metrics');

-- 3. Check RLS is enabled
-- SELECT tablename, rowsecurity FROM pg_tables 
-- WHERE schemaname = 'public' AND tablename IN ('safety_events', 'user_safety_metrics');

-- 4. Test functions exist
-- SELECT proname FROM pg_proc WHERE proname IN ('get_user_safety_event_counts', 'get_recent_critical_events');
