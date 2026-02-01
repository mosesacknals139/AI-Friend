# AI Friend

Production-ready AI companion: memory-aware, safe, Stripe subscriptions. Next.js 14 (App Router), Supabase (Postgres + pgvector), OpenAI GPT-4o.

## Folder structure

```
/app
  /api          API routes (chat, auth, stripe, profile, conversations, memory-eval)
  /actions      Server actions (auth, profile)
  /login        Login/signup page
  /chat         Chat page; /chat/[id] conversation
  /settings     Settings page
  /profile      Profile + tone/display name form
  /billing      Billing + Stripe upgrade
  layout.tsx, page.tsx, globals.css
/components
  /ui           Button, Input, Card
  /chat         MessageList, ChatInput, ChatPanel
  /auth         LoginForm, SignUpForm
  /layout       Nav
/lib
  /supabase     Browser and server Supabase clients
/server
  openai.ts     System prompt, moderation, chat completion
  memory.ts     embedText, searchMemories, saveMemory, getRelevantMemories
  stripe.ts     createCheckoutSession, constructWebhookEvent
  rate-limit.ts checkRateLimit (in-memory, free tier cap)
  subscription.ts getSubscription, ensureUserRow, ensureSubscriptionRow
/supabase
  /migrations   001_schema.sql (tables + RLS), 002_functions.sql (match_memories)
/types
  index.ts      User, Message, Conversation, etc.
/styles
  globals.css   Tailwind
middleware.ts   Auth redirect (login required, redirect logged-in from /login)
.env.example   Env vars
```

## Setup

1. **Clone and install**
   ```bash
   cd AI-Friend
   npm install
   ```

2. **Supabase**
   - Create a project at supabase.com.
   - In SQL Editor, run `supabase/migrations/001_schema.sql` then `002_functions.sql`.
   - Enable Email auth (or add providers you need).
   - Copy Project URL and anon key to `.env`.

3. **Environment**
   ```bash
   cp .env.example .env
   ```
   Set:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (for API routes that need to bypass RLS: memory, webhooks, user/subscription upsert)
   - `OPENAI_API_KEY`
   - `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_ID` (subscription price ID)
   - `NEXT_PUBLIC_APP_URL` (e.g. `http://localhost:3000`; for Stripe redirects and memory-eval callback)
   - `DAILY_MESSAGE_CAP_FREE` (optional, default 10)

4. **Sync `public.users` with Auth**
   - On signup/signin, the app upserts `users` and `subscriptions` via `ensureUserRow` / `ensureSubscriptionRow`. Ensure your Supabase Auth is configured so sign-up creates users; then use the app’s login/signup so these run.
   - Alternatively, add a Supabase Auth trigger that inserts into `public.users` and `public.subscriptions` on `auth.users` insert.

5. **Stripe**
   - Create a product and recurring price; set `STRIPE_PRICE_ID`.
   - Webhook: point to `https://your-domain/api/stripe/webhook`, events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`. Use the signing secret as `STRIPE_WEBHOOK_SECRET`.

6. **Run**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`. Sign up, then use Chat, Profile, Billing.

7. **Deploy (Vercel)**
   - Connect repo, set all env vars, deploy. Set Stripe webhook URL to `https://your-vercel-domain/api/stripe/webhook`.
