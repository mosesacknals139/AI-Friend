# Memory System - Quick Reference

## 🚀 Quick Start

### 1. Run Migration
```sql
-- Execute: supabase/migrations/003_memory_system.sql
-- This is idempotent and safe to run multiple times
```

### 2. Integration (Already Done)
```typescript
// In chat API - BEFORE AI completion
const memoryContext = await retrieveContextMemories(message, userId);

// In chat API - AFTER AI response
await processMemoryAfterResponse(userMessage, assistantMessage, userId);
```

### 3. Verify
```bash
npm test __tests__/memory.test.ts
```

---

## 📦 Module Structure

```
/memory
├── types.ts          # Type definitions
├── evaluator.ts      # Memory promotion logic
├── store.ts          # Storage with embeddings
├── retrieve.ts       # Vector search
├── orchestrator.ts   # Main interface
└── index.ts          # Public exports

/lib
└── embeddings.ts     # OpenAI embeddings utility
```

---

## 🎯 Core Functions

### Retrieve Context (Before AI)
```typescript
import { retrieveContextMemories } from "@/memory/orchestrator";

const context = await retrieveContextMemories(userMessage, userId);
// Returns: "- User likes coffee\n- User lives in NYC"
```

### Process Memory (After AI)
```typescript
import { processMemoryAfterResponse } from "@/memory/orchestrator";

const stored = await processMemoryAfterResponse(
  userMessage,
  assistantMessage,
  userId,
  recentMessages // optional
);
// Returns: true if stored, false otherwise
```

---

## 🔍 What Gets Stored?

### ✅ YES
- Identity facts (name, age, location)
- Preferences (likes, dislikes)
- Goals and aspirations
- Repeated information
- Long-term traits

### ❌ NO
- Medical info
- Passwords/secrets
- Sensitive data
- Raw chat logs
- Temporary tasks
- Trivial chit-chat

---

## 🛡️ Safety Guarantees

1. **Silent Failures** - Never crashes chat
2. **Error Handling** - All operations wrapped in try/catch
3. **Sensitive Filtering** - Automatic detection of passwords, SSN, etc.
4. **Type Safety** - Full TypeScript coverage
5. **Validation** - Input validation on all functions

---

## 💰 Cost Per 1000 Messages

- Retrieval: $0.02
- Storage (20% rate): $0.04
- **Total: $0.06/day** or **$1.80/month**

---

## 🧪 Testing

```bash
# Run memory tests
npm test __tests__/memory.test.ts

# Run all tests
npm test

# Watch mode
npm run test:watch
```

---

## 📊 Performance

| Operation | Latency | Cost |
|-----------|---------|------|
| Retrieve | 200-500ms | $0.00002 |
| Store | 1-2s | $0.0002 |
| Evaluate | 500-1000ms | $0.00015 |

---

## 🔧 Troubleshooting

### Memory not storing?
1. Check user has paid subscription (`isPaid = true`)
2. Check OpenAI API key is set
3. Check logs for `[Memory Evaluator]` errors

### Memory not retrieving?
1. Check database has memories for user
2. Check similarity threshold (default 0.5)
3. Check logs for `[Memory Retrieval]` errors

### Database errors?
1. Verify migration ran successfully
2. Check pgvector extension: `SELECT * FROM pg_extension WHERE extname = 'vector'`
3. Check RLS policies allow service role access

---

## 📝 Example Usage

```typescript
// Full lifecycle example
import { memoryLifecycle } from "@/memory/orchestrator";

const { context, afterResponse } = await memoryLifecycle(
  "I love pizza",
  "user-123"
);

// Use context in system prompt
const systemPrompt = `You are a helpful assistant.
${context ? `\nRelevant facts:\n${context}` : ""}`;

// After AI responds
const stored = await afterResponse("That's great! Pizza is delicious.");
console.log(stored ? "Memory stored" : "Not worth storing");
```

---

## 🎓 Best Practices

1. **Always use orchestrator** - Don't call evaluator/store/retrieve directly
2. **Non-blocking** - Use `.catch()` on `processMemoryAfterResponse()`
3. **Paid users only** - Check subscription before calling
4. **Recent context** - Pass last 6 messages to evaluator for better decisions
5. **Monitor logs** - Watch for errors in production

---

## 🔗 Related Files

- **Integration**: `app/api/chat/route.ts` (lines 9, 92, 125-135)
- **Migration**: `supabase/migrations/003_memory_system.sql`
- **Tests**: `__tests__/memory.test.ts`
- **Documentation**: `PHASE2_INTEGRATION.md`

---

**Status:** ✅ Production Ready  
**Last Updated:** 2026-01-31
