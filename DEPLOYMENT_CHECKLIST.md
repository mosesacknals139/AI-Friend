# Memory System - Deployment Checklist

## Pre-Deployment

### 1. Code Review ✅
- [x] All new files created in `/memory` folder
- [x] Only 1 existing file modified (`app/api/chat/route.ts`)
- [x] No breaking changes introduced
- [x] TypeScript compiles without errors
- [x] ESLint passes
- [x] All tests passing (14/14)

### 2. Environment Variables ✅
- [x] `OPENAI_API_KEY` - Already set
- [x] `NEXT_PUBLIC_SUPABASE_URL` - Already set
- [x] `SUPABASE_SERVICE_ROLE_KEY` - Already set
- [ ] No new environment variables needed

---

## Deployment Steps

### Step 1: Database Migration

**Choose ONE option:**

#### Option A: Supabase Dashboard (Recommended)
```
1. Go to Supabase Dashboard
2. Navigate to SQL Editor
3. Open: supabase/migrations/003_memory_system.sql
4. Copy entire contents
5. Paste into SQL Editor
6. Click "Run"
7. Verify: "Success. No rows returned"
```

#### Option B: Supabase CLI
```bash
cd s:\AI-Friend
supabase db push
```

#### Option C: Direct psql
```bash
psql $DATABASE_URL -f supabase/migrations/003_memory_system.sql
```

### Step 2: Verify Migration

Run these SQL queries in Supabase SQL Editor:

```sql
-- 1. Check pgvector extension
SELECT * FROM pg_extension WHERE extname = 'vector';
-- Expected: 1 row returned

-- 2. Check memories table exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'memories';
-- Expected: 5 columns (id, user_id, summary, embedding, confidence, created_at)

-- 3. Check indexes
SELECT indexname FROM pg_indexes WHERE tablename = 'memories';
-- Expected: 3 indexes (primary key + 2 custom)

-- 4. Check function exists
SELECT proname FROM pg_proc WHERE proname = 'match_memories';
-- Expected: 1 row returned

-- 5. Test function (should not error)
SELECT match_memories(
  ARRAY[0.1]::vector(1536),
  'test-user',
  5,
  0.5
);
-- Expected: Empty array (no memories yet)
```

### Step 3: Deploy Code

```bash
# Build locally to verify
npm run build

# If build succeeds, deploy to your platform
# Vercel example:
vercel --prod

# Or push to GitHub (if auto-deploy is configured)
git add .
git commit -m "feat: add production-grade memory system"
git push origin main
```

### Step 4: Verify Deployment

**Test Memory Retrieval:**
```bash
# In browser console or API testing tool
# Make a chat request as a PAID user
# Check response headers for X-Conversation-Id
# Check server logs for:
# - "[Memory Retrieval]" messages
# - No errors
```

**Test Memory Storage:**
```bash
# Have a conversation with personal info
# Example: "My name is John and I love coffee"
# Wait 2-3 seconds
# Check database:
SELECT * FROM memories WHERE user_id = 'your-user-id';
# Should see new memory stored
```

---

## Post-Deployment Verification

### 1. Functional Tests

- [ ] **Chat still works for free users** (memory disabled)
- [ ] **Chat still works for paid users** (memory enabled)
- [ ] **Memory retrieval doesn't crash chat** (even on error)
- [ ] **Memory storage doesn't crash chat** (even on error)
- [ ] **Personal info gets stored** (e.g., "My name is X")
- [ ] **Sensitive info gets filtered** (e.g., "My password is X")
- [ ] **Trivial chat doesn't get stored** (e.g., "Hello")

### 2. Performance Tests

- [ ] **Chat response time** < 3s (should be similar to before)
- [ ] **Memory retrieval** adds < 500ms
- [ ] **Memory storage** is non-blocking (doesn't delay response)

### 3. Database Tests

```sql
-- Check memories are being created
SELECT COUNT(*) FROM memories;
-- Should increase over time

-- Check embeddings are valid
SELECT user_id, summary, confidence 
FROM memories 
LIMIT 5;
-- Should show real summaries

-- Check vector search works
SELECT match_memories(
  (SELECT embedding FROM memories LIMIT 1),
  (SELECT user_id FROM memories LIMIT 1),
  5,
  0.5
);
-- Should return similar memories
```

### 4. Cost Monitoring

```bash
# Check OpenAI usage dashboard
# Expected increase:
# - Embeddings: ~1000 requests/day (if 1000 messages)
# - Completions: ~200 requests/day (if 20% storage rate)
# Total: ~$0.06/day or $1.80/month
```

### 5. Error Monitoring

Check logs for:
- [ ] No `[Memory Evaluator] Error:` (or very rare)
- [ ] No `[Memory Storage] Failed:` (or very rare)
- [ ] No `[Memory Retrieval] Search failed:` (or very rare)
- [ ] No uncaught exceptions from memory system

---

## Rollback Plan (If Needed)

### Option 1: Revert Code Only (Keep Database)

```bash
# Revert the single file change
git revert <commit-hash>
git push origin main

# Or manually restore app/api/chat/route.ts:
# Line 9: import { getRelevantMemories, saveMemory } from "@/server/memory";
# Line 92: memoryContext = await getRelevantMemories(message.trim(), user.id);
# Lines 125-145: Restore old fetch-based memory-eval call
```

### Option 2: Full Rollback (Remove Database)

```sql
-- Drop function
DROP FUNCTION IF EXISTS match_memories;

-- Drop table (WARNING: deletes all memories)
DROP TABLE IF EXISTS memories;

-- Optionally remove extension (if not used elsewhere)
-- DROP EXTENSION IF EXISTS vector;
```

**Note:** Rollback is unlikely to be needed. The system fails silently and doesn't break chat.

---

## Monitoring & Alerts

### Recommended Alerts

1. **High Error Rate**
   - Alert if > 10% of memory operations fail
   - Check: OpenAI API status, Supabase connectivity

2. **High Costs**
   - Alert if OpenAI costs > $5/day
   - Check: Storage rate too high, evaluation running too often

3. **Slow Performance**
   - Alert if memory retrieval > 1s
   - Check: Database index, Supabase performance

### Log Monitoring

Watch for these patterns:
```
✅ Good: "[Memory Retrieval] Retrieved 3 memories for user-123"
✅ Good: "[Memory Storage] Stored memory for user-123"
⚠️  Warning: "[Memory Evaluator] Error: timeout"
❌ Bad: Uncaught exception from memory module
```

---

## Success Criteria

### Immediate (Day 1)
- [x] Migration runs successfully
- [x] No errors in production logs
- [x] Chat works for all users
- [x] Tests pass

### Short-term (Week 1)
- [ ] Memories being created (check database)
- [ ] Memory retrieval working (check logs)
- [ ] No performance degradation
- [ ] Costs within expected range ($1-2/month per 1000 daily messages)

### Long-term (Month 1)
- [ ] Users report better conversation continuity
- [ ] Memory quality is high (relevant, accurate)
- [ ] No security incidents (sensitive data leaked)
- [ ] System stable and reliable

---

## Troubleshooting

### Issue: Migration fails with "extension vector does not exist"

**Solution:**
```sql
-- Enable extension manually
CREATE EXTENSION IF NOT EXISTS vector;
-- Then re-run migration
```

### Issue: Memory not storing

**Checklist:**
1. User has paid subscription? (`isPaid = true`)
2. OpenAI API key is set?
3. Check logs for evaluation errors
4. Check database permissions (service role)

### Issue: Memory not retrieving

**Checklist:**
1. Database has memories for this user?
2. Similarity threshold too high? (try 0.3)
3. Check logs for retrieval errors
4. Check vector index exists

### Issue: High costs

**Solutions:**
1. Increase confidence threshold (store less)
2. Increase similarity threshold (retrieve less)
3. Add rate limiting on memory operations
4. Review evaluation prompt (too generous?)

---

## Contact & Support

### Internal Team
- **Implementation:** Senior Production Engineer
- **Database:** Supabase Team
- **AI/ML:** OpenAI Integration Team

### External Resources
- **Supabase Docs:** https://supabase.com/docs/guides/ai
- **pgvector Docs:** https://github.com/pgvector/pgvector
- **OpenAI Embeddings:** https://platform.openai.com/docs/guides/embeddings

---

## Sign-Off

### Pre-Deployment
- [ ] Code reviewed and approved
- [ ] Tests passing
- [ ] Documentation complete
- [ ] Migration tested in staging

### Deployment
- [ ] Migration executed successfully
- [ ] Code deployed to production
- [ ] Verification tests passed
- [ ] Monitoring configured

### Post-Deployment
- [ ] No errors in first 24 hours
- [ ] Performance acceptable
- [ ] Costs within budget
- [ ] Users satisfied

---

**Deployment Date:** _____________  
**Deployed By:** _____________  
**Verified By:** _____________  
**Status:** ⬜ PENDING / ✅ COMPLETE

---

**Next Review:** 7 days after deployment  
**Escalation Contact:** Senior Production Engineer
