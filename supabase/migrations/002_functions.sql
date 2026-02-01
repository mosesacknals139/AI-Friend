-- Function: search memories by embedding (cosine similarity)
CREATE OR REPLACE FUNCTION match_memories(
  query_embedding vector(1536),
  match_user_id UUID,
  match_count INT DEFAULT 5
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
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- RLS still applies to memories table; this function runs with DEFINER so we need to pass user_id and only return that user's rows (we do).
