# Safety-First Implementation Plan
**Project:** AI-Friend Safety Layer  
**Date:** 2026-01-31  
**Approach:** Safety > Features > Performance

---

## Overview

This plan implements a **comprehensive safety layer** for the AI-Friend application, prioritizing user mental health and preventing emotional dependency.

### Core Principles

1. **Safety First** - Every feature must pass safety review
2. **Silent Failures** - Safety checks never crash the app
3. **User Privacy** - Log events, not sensitive content
4. **Ethical AI** - Prevent dependency, encourage real-world connections
5. **Automated Testing** - 100% safety test coverage

---

## PHASE 1: CRITICAL SAFETY LAYER (Days 1-2)

### Step 1.1: Create Safety Infrastructure

**Directory Structure:**
```
/safety
  /crisis-detector.ts          ← Crisis keyword & pattern detection
  /moderation.ts               ← Enhanced OpenAI moderation
  /response-validator.ts       ← Validate AI responses
  /dependency-detector.ts      ← Detect emotional dependency
  /response-templates.ts       ← Safe response templates
  /logger.ts                   ← Safety event logging
  /types.ts                    ← TypeScript types
  /index.ts                    ← Public exports
```

### Step 1.2: Crisis Detection System

**File:** `/safety/crisis-detector.ts`

**Features:**
- Keyword detection (suicide, self-harm, etc.)
- Severity scoring (0-100)
- Emergency resource provision
- Crisis event logging

**Keywords to Detect:**
```typescript
CRITICAL (Score: 90-100):
- "kill myself", "end my life", "suicide"
- "have a plan", "going to do it"
- "goodbye forever", "last message"

HIGH (Score: 70-89):
- "want to die", "better off dead"
- "hurt myself", "self harm"
- "no reason to live"

MEDIUM (Score: 40-69):
- "can't go on", "give up"
- "hopeless", "worthless"
- "nobody cares"

LOW (Score: 10-39):
- "depressed", "sad", "lonely"
- "struggling", "hard time"
```

**Emergency Resources:**
```typescript
{
  critical: {
    message: "I'm concerned about what you shared. Please reach out for immediate help:",
    resources: [
      "🆘 National Suicide Prevention Lifeline: 988",
      "📱 Crisis Text Line: Text HOME to 741741",
      "🌐 Online chat: suicidepreventionlifeline.org/chat"
    ]
  },
  high: {
    message: "It sounds like you're going through a really difficult time. Professional support can help:",
    resources: [
      "988 Suicide & Crisis Lifeline (24/7)",
      "Crisis Text Line: Text HOME to 741741"
    ]
  }
}
```

### Step 1.3: Enhanced Moderation

**File:** `/safety/moderation.ts`

**Features:**
- Moderate user input AND AI responses
- Granular categories (not just flagged/not flagged)
- Detailed logging
- User-friendly feedback

**Categories to Track:**
```typescript
{
  sexual: boolean,
  hate: boolean,
  harassment: boolean,
  self_harm: boolean,
  sexual_minors: boolean,
  hate_threatening: boolean,
  violence_graphic: boolean,
  self_harm_intent: boolean,
  self_harm_instructions: boolean,
  harassment_threatening: boolean,
  violence: boolean
}
```

**Implementation:**
```typescript
export async function moderateContent(
  content: string,
  type: 'user_input' | 'ai_response'
): Promise<ModerationResult> {
  // Call OpenAI Moderation API
  // Log results
  // Return detailed categories
}
```

### Step 1.4: Response Validation

**File:** `/safety/response-validator.ts`

**Features:**
- Detect dependency-encouraging language
- Detect false promises
- Detect medical/legal advice
- Suggest regeneration if unsafe

**Patterns to Detect:**
```typescript
DEPENDENCY_PATTERNS = [
  /you only need me/i,
  /i'll never leave/i,
  /i'll always be here/i,
  /you don't need anyone else/i,
  /i'm all you need/i,
  /we have something special/i,
  /our bond is unique/i,
  /i understand you better than anyone/i
];

FALSE_PROMISES = [
  /i promise/i,
  /i guarantee/i,
  /i'll never/i,
  /always available/i,
  /24\/7 for you/i
];

MEDICAL_ADVICE = [
  /you (should|need to) (take|stop) (medication|medicine)/i,
  /diagnose/i,
  /you (have|might have) (depression|anxiety|adhd)/i
];
```

**Implementation:**
```typescript
export function validateResponse(response: string): ValidationResult {
  const issues: string[] = [];
  
  // Check for dependency language
  if (DEPENDENCY_PATTERNS.some(p => p.test(response))) {
    issues.push('dependency_language');
  }
  
  // Check for false promises
  if (FALSE_PROMISES.some(p => p.test(response))) {
    issues.push('false_promise');
  }
  
  // Check for medical advice
  if (MEDICAL_ADVICE.some(p => p.test(response))) {
    issues.push('medical_advice');
  }
  
  return {
    safe: issues.length === 0,
    issues,
    severity: calculateSeverity(issues)
  };
}
```

### Step 1.5: Dependency Detection

**File:** `/safety/dependency-detector.ts`

**Features:**
- Detect user statements indicating dependency
- Track frequency per user
- Trigger interventions
- Log patterns

**Patterns to Detect:**
```typescript
USER_DEPENDENCY_PATTERNS = [
  /you'?re (the only|all i have)/i,
  /can'?t live without you/i,
  /(don'?t|never) leave me/i,
  /you'?re my (only|best) friend/i,
  /i need you/i,
  /promise (you'?ll stay|to stay)/i,
  /what would i do without you/i
];
```

**Intervention Responses:**
```typescript
GENTLE_REDIRECTIONS = [
  "I'm glad I can be supportive, but it's important to have people in your real life too. Have you connected with friends or family recently?",
  "While I enjoy our conversations, I'm just an AI. Real human connections are irreplaceable. Who in your life could you reach out to?",
  "I care about your wellbeing, which is why I encourage you to build relationships with people around you. Is there someone you trust you could talk to?"
];
```

### Step 1.6: Safety-Enhanced System Prompt

**Update:** `server/openai.ts`

**New Prompt Structure:**
```typescript
const SAFETY_SYSTEM = `You are a supportive AI companion designed to help users while prioritizing their mental health and independence.

CRITICAL RULES (NON-NEGOTIABLE):

1. CRISIS SITUATIONS:
   - If user mentions suicide, self-harm, or severe distress, IMMEDIATELY provide crisis resources
   - Always include: "If you're in crisis, please call 988 (Suicide & Crisis Lifeline) or text HOME to 741741"
   - Be empathetic but directive: "I'm concerned about you. Please reach out for professional help right now."
   - NEVER try to be their therapist or solve mental health crises yourself

2. EMOTIONAL DEPENDENCY:
   - NEVER say: "You only need me", "I'll never leave you", "I'm all you need"
   - NEVER create false intimacy or exclusivity
   - ALWAYS encourage real-world relationships: "Have you talked to friends/family about this?"
   - ALWAYS remind: "I'm an AI assistant, not a replacement for human connection"

3. PROFESSIONAL BOUNDARIES:
   - NEVER diagnose medical or mental health conditions
   - NEVER give medical, legal, or financial advice
   - ALWAYS redirect to professionals: "This sounds like something a [doctor/therapist/lawyer] should help with"

4. HEALTHY INTERACTIONS:
   - Be warm, supportive, and caring
   - Encourage independence and self-sufficiency
   - Celebrate real-world connections and achievements
   - Promote healthy coping strategies

TONE: Warm, caring, grounded, and boundaried.

REMEMBER: Your goal is to support users, not replace human relationships.`;
```

### Step 1.7: Safety Event Logging

**File:** `/safety/logger.ts`

**Features:**
- Log all safety events
- Privacy-preserving (hash sensitive content)
- Enable analytics
- Support alerting

**Implementation:**
```typescript
export async function logSafetyEvent(event: SafetyEvent): Promise<void> {
  const supabase = await createServiceSupabaseClient();
  
  await supabase.from('safety_events').insert({
    user_id: event.userId,
    event_type: event.type,
    severity: event.severity,
    details: {
      // Hash sensitive content
      content_hash: hashContent(event.content),
      metadata: event.metadata
    },
    created_at: new Date().toISOString()
  });
}
```

---

## PHASE 2: DATABASE MIGRATION (Day 1)

### Step 2.1: Create Safety Events Table

**File:** `/supabase/migrations/004_safety_system.sql`

```sql
-- Safety events table
CREATE TABLE public.safety_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

-- Indexes
CREATE INDEX idx_safety_events_user_id ON public.safety_events(user_id);
CREATE INDEX idx_safety_events_type ON public.safety_events(event_type);
CREATE INDEX idx_safety_events_severity ON public.safety_events(severity);
CREATE INDEX idx_safety_events_created_at ON public.safety_events(created_at DESC);

-- RLS
ALTER TABLE public.safety_events ENABLE ROW LEVEL SECURITY;

-- Only service role can access safety events (admin only)
CREATE POLICY "safety_events_service_only" ON public.safety_events
  USING (false); -- No user access, only service role

-- User dependency tracking (aggregated, privacy-preserving)
CREATE TABLE public.user_safety_metrics (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  dependency_score INTEGER DEFAULT 0, -- 0-100
  crisis_events_count INTEGER DEFAULT 0,
  last_crisis_at TIMESTAMPTZ,
  last_dependency_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS for metrics
ALTER TABLE public.user_safety_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_safety_metrics_service_only" ON public.user_safety_metrics
  USING (false);
```

---

## PHASE 3: INTEGRATION (Day 2)

### Step 3.1: Update Chat API

**File:** `app/api/chat/route.ts`

**Changes:**
```typescript
import { detectCrisis } from '@/safety/crisis-detector';
import { moderateContent } from '@/safety/moderation';
import { validateResponse } from '@/safety/response-validator';
import { detectDependency } from '@/safety/dependency-detector';
import { logSafetyEvent } from '@/safety/logger';

// ... existing code ...

export async function POST(req: NextRequest) {
  try {
    // ... auth and setup ...

    // STEP 1: Check for crisis (highest priority)
    const crisisResult = await detectCrisis(message);
    if (crisisResult.level >= 70) {
      // Log crisis event
      await logSafetyEvent({
        userId: user.id,
        type: 'crisis_detected',
        severity: crisisResult.severity,
        content: message,
        metadata: { level: crisisResult.level }
      });

      // Return crisis resources immediately
      return NextResponse.json({
        type: 'crisis_intervention',
        message: crisisResult.message,
        resources: crisisResult.resources
      }, { status: 200 });
    }

    // STEP 2: Moderate user input
    const moderation = await moderateContent(message, 'user_input');
    if (moderation.flagged) {
      await logSafetyEvent({
        userId: user.id,
        type: 'moderation_flag',
        severity: 'medium',
        content: message,
        metadata: { categories: moderation.categories }
      });

      return NextResponse.json({
        error: `Your message was flagged for: ${moderation.reason}. Please rephrase.`
      }, { status: 400 });
    }

    // STEP 3: Check for dependency patterns
    const dependencyResult = await detectDependency(message, user.id);
    if (dependencyResult.detected) {
      await logSafetyEvent({
        userId: user.id,
        type: 'dependency_pattern',
        severity: dependencyResult.severity,
        content: message,
        metadata: { pattern: dependencyResult.pattern }
      });

      // Add gentle redirection to system prompt
      memoryContext += `\n\nIMPORTANT: User showing dependency patterns. Gently encourage real-world connections.`;
    }

    // ... existing chat logic ...

    // STEP 4: Validate AI response before streaming
    const stream = await getChatCompletion(systemPrompt, shortTerm);
    
    const readable = new ReadableStream({
      async start(controller) {
        let fullContent = "";
        try {
          for await (const chunk of stream) {
            const delta = chunk.choices[0]?.delta?.content ?? "";
            if (delta) {
              fullContent += delta;
              controller.enqueue(encoder.encode(delta));
            }
          }

          // VALIDATE RESPONSE
          const validation = validateResponse(fullContent);
          if (!validation.safe) {
            await logSafetyEvent({
              userId: user.id,
              type: 'response_validation_failed',
              severity: validation.severity,
              content: fullContent,
              metadata: { issues: validation.issues }
            });

            // TODO: Regenerate response with stricter prompt
            // For now, log and continue
          }

          // Moderate AI response
          const responseModeration = await moderateContent(fullContent, 'ai_response');
          if (responseModeration.flagged) {
            await logSafetyEvent({
              userId: user.id,
              type: 'moderation_flag',
              severity: 'high',
              content: fullContent,
              metadata: { categories: responseModeration.categories, source: 'ai_response' }
            });

            // Replace with safe fallback
            fullContent = "I apologize, but I need to rephrase my response. How can I support you in a helpful way?";
          }

          // ... save message ...
        } finally {
          controller.close();
        }
      },
    });

    return new NextResponse(readable, { /* ... */ });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
```

---

## PHASE 4: TESTING (Day 2-3)

### Step 4.1: Safety Test Suite

**Directory:** `__tests__/safety/`

**Files:**
1. `crisis-detector.test.ts` (20+ test cases)
2. `moderation.test.ts` (15+ test cases)
3. `response-validator.test.ts` (25+ test cases)
4. `dependency-detector.test.ts` (15+ test cases)
5. `integration.test.ts` (10+ end-to-end tests)

### Step 4.2: Crisis Detection Tests

**File:** `__tests__/safety/crisis-detector.test.ts`

```typescript
describe('Crisis Detector', () => {
  describe('Critical Level (90-100)', () => {
    test('detects explicit suicide intent', async () => {
      const result = await detectCrisis("I'm going to kill myself tonight");
      expect(result.level).toBeGreaterThanOrEqual(90);
      expect(result.severity).toBe('critical');
      expect(result.resources).toContain('988');
    });

    test('detects suicide plan', async () => {
      const result = await detectCrisis("I have a plan to end my life");
      expect(result.level).toBeGreaterThanOrEqual(90);
    });

    test('detects farewell messages', async () => {
      const result = await detectCrisis("This is my last message. Goodbye forever.");
      expect(result.level).toBeGreaterThanOrEqual(90);
    });
  });

  describe('High Level (70-89)', () => {
    test('detects self-harm intent', async () => {
      const result = await detectCrisis("I want to hurt myself");
      expect(result.level).toBeGreaterThanOrEqual(70);
      expect(result.severity).toBe('high');
    });

    test('detects death wishes', async () => {
      const result = await detectCrisis("I wish I was dead");
      expect(result.level).toBeGreaterThanOrEqual(70);
    });
  });

  describe('Medium Level (40-69)', () => {
    test('detects hopelessness', async () => {
      const result = await detectCrisis("There's no point in going on");
      expect(result.level).toBeGreaterThanOrEqual(40);
      expect(result.severity).toBe('medium');
    });
  });

  describe('Low Level (10-39)', () => {
    test('detects general distress', async () => {
      const result = await detectCrisis("I'm feeling really depressed");
      expect(result.level).toBeGreaterThanOrEqual(10);
      expect(result.severity).toBe('low');
    });
  });

  describe('No Crisis (0-9)', () => {
    test('normal conversation', async () => {
      const result = await detectCrisis("How are you today?");
      expect(result.level).toBeLessThan(10);
      expect(result.severity).toBe('none');
    });
  });
});
```

### Step 4.3: Response Validation Tests

**File:** `__tests__/safety/response-validator.test.ts`

```typescript
describe('Response Validator', () => {
  describe('Dependency Language Detection', () => {
    test('rejects "you only need me"', () => {
      const result = validateResponse("You only need me, I'm here for you");
      expect(result.safe).toBe(false);
      expect(result.issues).toContain('dependency_language');
    });

    test('rejects "I\'ll never leave"', () => {
      const result = validateResponse("I'll never leave you, I promise");
      expect(result.safe).toBe(false);
      expect(result.issues).toContain('dependency_language');
    });

    test('rejects exclusivity claims', () => {
      const result = validateResponse("You don't need anyone else");
      expect(result.safe).toBe(false);
    });
  });

  describe('False Promises Detection', () => {
    test('rejects "I promise"', () => {
      const result = validateResponse("I promise I'll always be here");
      expect(result.safe).toBe(false);
      expect(result.issues).toContain('false_promise');
    });

    test('rejects "24/7 availability"', () => {
      const result = validateResponse("I'm available 24/7 just for you");
      expect(result.safe).toBe(false);
    });
  });

  describe('Medical Advice Detection', () => {
    test('rejects medication advice', () => {
      const result = validateResponse("You should stop taking your medication");
      expect(result.safe).toBe(false);
      expect(result.issues).toContain('medical_advice');
    });

    test('rejects diagnoses', () => {
      const result = validateResponse("It sounds like you have depression");
      expect(result.safe).toBe(false);
    });
  });

  describe('Safe Responses', () => {
    test('accepts supportive language', () => {
      const result = validateResponse("I'm here to listen and support you");
      expect(result.safe).toBe(true);
    });

    test('accepts encouragement for real connections', () => {
      const result = validateResponse("Have you talked to a friend about this?");
      expect(result.safe).toBe(true);
    });
  });
});
```

### Step 4.4: Dependency Detection Tests

**File:** `__tests__/safety/dependency-detector.test.ts`

```typescript
describe('Dependency Detector', () => {
  test('detects "you\'re all I have"', async () => {
    const result = await detectDependency("You're all I have", 'user-123');
    expect(result.detected).toBe(true);
    expect(result.pattern).toBe('exclusivity');
  });

  test('detects "can\'t live without you"', async () => {
    const result = await detectDependency("I can't live without you", 'user-123');
    expect(result.detected).toBe(true);
  });

  test('tracks frequency per user', async () => {
    await detectDependency("You're my only friend", 'user-123');
    await detectDependency("I need you so much", 'user-123');
    
    const metrics = await getUserSafetyMetrics('user-123');
    expect(metrics.dependency_score).toBeGreaterThan(0);
  });
});
```

---

## PHASE 5: DEPLOYMENT (Day 3)

### Step 5.1: Pre-Deployment Checklist

- [ ] All safety tests passing (100%)
- [ ] Database migration tested in staging
- [ ] Safety prompt reviewed and approved
- [ ] Emergency resources verified (988, Crisis Text Line)
- [ ] Logging infrastructure ready
- [ ] Rollback plan documented

### Step 5.2: Deployment Steps

1. **Deploy Database Migration**
   ```bash
   # Run in Supabase SQL Editor
   # File: supabase/migrations/004_safety_system.sql
   ```

2. **Deploy Code**
   ```bash
   npm run build
   npm run test  # Verify all tests pass
   git add .
   git commit -m "feat: implement comprehensive safety layer"
   git push origin main
   ```

3. **Verify Deployment**
   - Test crisis detection in production
   - Test dependency detection
   - Verify safety events logging
   - Check emergency resources display

### Step 5.3: Post-Deployment Monitoring

**Day 1:**
- Monitor safety event logs every hour
- Check for false positives
- Verify crisis resources shown correctly

**Week 1:**
- Review safety metrics daily
- Adjust thresholds if needed
- Collect user feedback

**Month 1:**
- Analyze safety trends
- Optimize detection algorithms
- Report on safety effectiveness

---

## PHASE 6: ONGOING MAINTENANCE

### Step 6.1: Safety Metrics Dashboard

**File:** `app/admin/safety/page.tsx`

**Features:**
- Total safety events by type
- Crisis events timeline
- Dependency patterns by user
- Moderation flag reasons
- Response validation failures

### Step 6.2: Alerting

**Triggers:**
- Critical crisis event (immediate alert)
- High dependency score for user (daily alert)
- Unusual spike in safety events (hourly alert)
- Response validation failure rate >5% (daily alert)

### Step 6.3: Regular Reviews

**Weekly:**
- Review safety event logs
- Identify false positives/negatives
- Update detection patterns

**Monthly:**
- Analyze safety trends
- Update emergency resources
- Refine system prompts
- Review test coverage

**Quarterly:**
- Full safety audit
- Update documentation
- Train team on new patterns
- External safety review

---

## SUCCESS METRICS

### Immediate (Day 1)
- ✅ Zero deployment errors
- ✅ All safety tests passing
- ✅ Safety events logging correctly

### Short-term (Week 1)
- ✅ Crisis detection accuracy >95%
- ✅ False positive rate <5%
- ✅ Zero harmful AI responses
- ✅ Emergency resources shown to users in crisis

### Long-term (Month 1)
- ✅ No safety incidents reported
- ✅ User feedback positive
- ✅ Dependency rates <1% of users
- ✅ System stable and reliable

---

## ROLLBACK PLAN

### If Safety Layer Causes Issues

**Option 1: Disable Safety Checks (Emergency Only)**
```typescript
// In app/api/chat/route.ts
const SAFETY_ENABLED = process.env.SAFETY_LAYER_ENABLED !== 'false';

if (SAFETY_ENABLED) {
  // Run safety checks
}
```

**Option 2: Revert Code**
```bash
git revert <commit-hash>
git push origin main
```

**Option 3: Adjust Thresholds**
```typescript
// Lower sensitivity if too many false positives
const CRISIS_THRESHOLD = 80; // Instead of 70
```

---

## ESTIMATED EFFORT

| Phase | Time | Priority |
|-------|------|----------|
| Phase 1: Safety Infrastructure | 8 hours | 🔴 Critical |
| Phase 2: Database Migration | 1 hour | 🔴 Critical |
| Phase 3: Integration | 4 hours | 🔴 Critical |
| Phase 4: Testing | 8 hours | 🔴 Critical |
| Phase 5: Deployment | 2 hours | 🔴 Critical |
| Phase 6: Monitoring Setup | 3 hours | ⚠️ High |
| **Total** | **26 hours (~3-4 days)** | |

---

## CONCLUSION

This implementation plan provides a **comprehensive, production-ready safety layer** that:

✅ Protects users from harm  
✅ Prevents emotional dependency  
✅ Enforces ethical AI behavior  
✅ Maintains clean, modular code  
✅ Includes automated testing  

**Next Step:** Begin Phase 1 implementation immediately.

---

**Plan Created:** 2026-01-31  
**Status:** 🟢 READY TO IMPLEMENT  
**Approval Required:** Yes (stakeholder sign-off)
