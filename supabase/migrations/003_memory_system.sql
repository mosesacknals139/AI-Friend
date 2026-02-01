-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- Memory System Migration (Idempotent)
-- This migration is safe to run multiple times
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Enable pgvector extension (idempotent)
CREATE EXTENSION IF NOT EXISTS vector;

-- Create memories table if not exists
CREATE TABLE IF NOT EXISTS public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  embedding vector(1536),
  confidence NUMERIC(3,2) NOT NULL DEFAULT 0.7,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create index on user_id if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE tablename = 'memories' AND indexname = 'idx_memories_user_id_v2'
  ) THEN
    CREATE INDEX idx_memories_user_id_v2 ON public.memories(user_id);
  END IF;
END $$;

-- Create ivfflat index on embedding if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE tablename = 'memories' AND indexname = 'idx_memories_embedding_v2'
  ) THEN
    CREATE INDEX idx_memories_embedding_v2 ON public.memories 
    USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
  END IF;
END $$;

-- Enable RLS (idempotent)
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (for clean recreation)
DROP POLICY IF EXISTS "memories_select_own_v2" ON public.memories;
DROP POLICY IF EXISTS "memories_insert_service" ON public.memories;

-- Create RLS policies
-- Users can read their own memories
CREATE POLICY "memories_select_own_v2" ON public.memories 
  FOR SELECT 
  USING (user_id = auth.uid()::text);

-- Service role can insert memories (for background processing)
CREATE POLICY "memories_insert_service" ON public.memories 
  FOR INSERT 
  WITH CHECK (true);

-- Create or replace match_memories function
CREATE OR REPLACE FUNCTION match_memories(
  query_embedding vector(1536),
  match_user_id TEXT,
  match_count INT DEFAULT 5,
  similarity_threshold FLOAT DEFAULT 0.5
)
RETURNS TABLE (
  id UUID,
  summary TEXT,
  confidence NUMERIC,
  similarity FLOAT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id,
    m.summary,
    m.confidence,
    1 - (m.embedding <=> query_embedding) AS similarity
  FROM public.memories m
  WHERE m.user_id = match_user_id
    AND (1 - (m.embedding <=> query_embedding)) >= similarity_threshold
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION match_memories TO authenticated;
GRANT EXECUTE ON FUNCTION match_memories TO service_role;

-- Add helpful comment
COMMENT ON TABLE public.memories IS 'Long-term memory storage with vector embeddings for semantic search';
COMMENT ON FUNCTION match_memories IS 'Semantic similarity search for user memories using cosine distance';
