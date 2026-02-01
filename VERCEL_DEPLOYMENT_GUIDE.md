# 🚀 Vercel Deployment Guide - whythis.space

**Created:** 2026-02-01  
**Domain:** whythis.space  
**App:** AI-Friend (Next.js 14.2.18)

---

## ⚠️ CURRENT STATUS

### Build Status: **FAILING** ❌
Your local build is currently failing due to TypeScript errors. We need to fix these before deploying.

---

## 📋 STEP-BY-STEP DEPLOYMENT ROADMAP

### 🔧 **PHASE 1: Fix Local Build** (CRITICAL - DO THIS FIRST)

#### 1.1 Identify TypeScript Errors

Run this command and **paste the FULL output** below:
```powershell
npx tsc --noEmit
```

**Current Error Preview:**
```
__tests__/api/chat.test.ts(7,52): error
memory/evaluator.ts(6,20): error TS...
```

#### 1.2 Common TypeScript Fixes for Next.js

Based on your project structure, check these files:

**Priority Files to Check:**
1. `__tests__/api/chat.test.ts` - Line 7, column 52
2. `memory/evaluator.ts` - Line 6, column 20
3. `memory/lib/embeddings.ts` - Line 6

**Common Issues:**
- Missing type declarations (`@types/` packages)
- Incorrect import paths
- Type mismatches in test files
- Missing environment variable types

#### 1.3 Test Local Build

After fixing TypeScript errors:
```powershell
# Clean build
rm -r -fo .next
npm run build
```

**Expected Output:**
```
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages (X/Y)
✓ Finalizing page optimization

Route (app)                              Size     First Load JS
┌ ○ /                                   XXX kB        XXX kB
└ ○ /login                              XXX kB        XXX kB
...
```

---

### 🌐 **PHASE 2: Configure Environment Variables**

#### 2.1 Required Environment Variables for Vercel

Go to **Vercel Dashboard** → **Your Project** → **Settings** → **Environment Variables**

Add these (copy from your `.env.local`):

| Variable Name | Environment | Required |
|---------------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview, Development | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview, Development | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview, Development | ✅ |
| `OPENAI_API_KEY` | Production, Preview, Development | ✅ |
| `STRIPE_SECRET_KEY` | Production, Preview, Development | ✅ |
| `STRIPE_WEBHOOK_SECRET` | Production, Preview | ⚠️ |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Production, Preview, Development | ✅ |
| `STRIPE_PRICE_ID` | Production, Preview, Development | ✅ |
| `NEXT_PUBLIC_APP_URL` | Production | ✅ |
| `DAILY_MESSAGE_CAP_FREE` | Production, Preview, Development | ✅ |

⚠️ **CRITICAL:** 
- For `NEXT_PUBLIC_APP_URL`, use `https://whythis.space` in Production
- For `STRIPE_WEBHOOK_SECRET`, you'll need to create a NEW webhook endpoint in Stripe for `https://whythis.space/api/webhooks/stripe`

#### 2.2 Update Stripe Webhook

1. Go to **Stripe Dashboard** → **Developers** → **Webhooks**
2. Click **Add endpoint**
3. Endpoint URL: `https://whythis.space/api/webhooks/stripe`
4. Events to listen to:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
5. Copy the **Signing secret** and add it to Vercel as `STRIPE_WEBHOOK_SECRET`

---

### ⚙️ **PHASE 3: Configure Vercel Project Settings**

#### 3.1 Vercel Build & Development Settings

Go to **Vercel Dashboard** → **Your Project** → **Settings** → **General**

| Setting | Value |
|---------|-------|
| **Framework Preset** | Next.js |
| **Root Directory** | `./` (leave blank) |
| **Build Command** | `npm run build` (or leave default) |
| **Output Directory** | `.next` (or leave default) |
| **Install Command** | `npm install` (or leave default) |
| **Node.js Version** | 18.x or 20.x |

#### 3.2 Vercel Function Settings (if needed)

Go to **Settings** → **Functions**

- **Function Region:** Choose closest to your users (e.g., `iad1` for US East)
- **Maximal Duration:** 10 seconds (default is fine)

---

### 🔗 **PHASE 4: Connect Custom Domain (whythis.space)**

#### 4.1 Add Domain in Vercel

1. Go to **Vercel Dashboard** → **Your Project** → **Settings** → **Domains**
2. Click **Add**
3. Enter: `whythis.space`
4. Click **Add**

Vercel will show you DNS configuration instructions.

#### 4.2 Configure DNS Records

**Option A: If you want Vercel to manage DNS completely**
- Go to your domain provider (Namecheap/GoDaddy/etc.)
- Change nameservers to Vercel's nameservers (Vercel will provide)

**Option B: Keep your current nameservers (RECOMMENDED)**

Add these records to your DNS provider:

| Type | Name | Value | TTL |
|------|------|-------|-----|
| **A** | `@` | `76.76.21.21` | 3600 |
| **CNAME** | `www` | `cname.vercel-dns.com.` | 3600 |

**Alternative (if you have a specific Vercel deployment URL):**
| Type | Name | Value | TTL |
|------|------|-------|-----|
| **CNAME** | `@` | `cname.vercel-dns.com.` | 3600 |
| **CNAME** | `www` | `cname.vercel-dns.com.` | 3600 |

⚠️ **Note:** Some DNS providers don't allow CNAME for apex domain (@), so use the A record instead.

#### 4.3 Add www Subdomain (Optional but Recommended)

1. In Vercel Domains, also add `www.whythis.space`
2. Configure to redirect to `whythis.space` (or vice versa)

#### 4.4 Verify DNS Propagation

Wait 5-60 minutes, then check:

```powershell
# Check DNS records
nslookup whythis.space
nslookup www.whythis.space

# Or use online tools:
# https://dnschecker.org/#A/whythis.space
```

---

### 🔐 **PHASE 5: SSL/HTTPS Configuration**

Vercel automatically provisions SSL certificates via Let's Encrypt.

**Verification:**
1. Once DNS is configured, Vercel will auto-generate SSL cert
2. Wait 5-10 minutes
3. Visit `https://whythis.space`
4. You should see a valid SSL certificate (padlock icon in browser)

---

### 🚢 **PHASE 6: Deploy & Verify**

#### 6.1 Trigger Deployment

**Option A: Push to Git**
```powershell
git add .
git commit -m "fix: resolve TypeScript errors for Vercel deployment"
git push origin main
```

Vercel will auto-deploy if connected to your Git repo.

**Option B: Manual Deploy via Vercel CLI**
```powershell
npm i -g vercel
vercel login
vercel --prod
```

#### 6.2 Verify Deployment

Once deployed, check:

1. **✅ Build Success:** Check Vercel deployment logs
2. **✅ Homepage:** Visit `https://whythis.space` → should redirect to `/login`
3. **✅ Login Page:** Visit `https://whythis.space/login`
4. **✅ API Routes:** Check browser network tab for API calls
5. **✅ Supabase Connection:** Test login/registration
6. **✅ Stripe Integration:** Test checkout flow
7. **✅ Chat Functionality:** After login, test chat

#### 6.3 Check Vercel Logs

If anything fails:
- Go to **Vercel Dashboard** → **Deployments** → **[Latest]** → **Runtime Logs**
- Check for errors in:
  - Build logs
  - Function logs
  - Edge logs

---

### 🔄 **PHASE 7: Auto-Deploy Setup**

#### 7.1 Git Integration

Ensure your Vercel project is connected to your Git repository:

1. **Vercel Dashboard** → **Project** → **Settings** → **Git**
2. **Production Branch:** `main` (or your default branch)
3. **Automatic Deployments:** ON

#### 7.2 Preview Deployments

- **Every commit to `main`** → Production deployment to `whythis.space`
- **Every PR/branch** → Preview deployment to `[branch]-your-project.vercel.app`

---

### ✅ **PHASE 8: Production Best Practices**

#### 8.1 Performance Optimization

**Add to `next.config.js`:**
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Optimize images
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
  
  // Compression
  compress: true,
  
  // Strict mode for better error catching
  reactStrictMode: true,
  
  // Optimize production builds
  productionBrowserSourceMaps: false,
  
  // Security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          }
        ]
      }
    ]
  }
};

module.exports = nextConfig;
```

#### 8.2 Analytics & Monitoring

**Add Vercel Analytics:**
```powershell
npm install @vercel/analytics
```

**Update `app/layout.tsx`:**
```typescript
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

#### 8.3 Error Monitoring (Optional)

Consider adding Sentry:
```powershell
npm install @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

#### 8.4 Supabase Production Settings

Update Supabase Dashboard:
1. **Settings** → **URL Configuration**
2. Add `https://whythis.space` to allowed redirect URLs
3. Update CORS settings if needed

#### 8.5 Rate Limiting & Security

Already implemented in your app:
- ✅ Daily message cap for free users
- ✅ Crisis detection
- ✅ Dependency prevention
- ✅ Response validation

**Additional: Add IP-based rate limiting (optional)**
- Use Vercel Edge Config or Upstash Redis
- Implement at API route level

---

## 🐛 TROUBLESHOOTING

### Issue: "TypeError: Cannot read property 'X' of undefined"
**Solution:** Check environment variables are set in Vercel

### Issue: "502 Bad Gateway"
**Solution:** Check Vercel function logs, likely API route timeout

### Issue: "Domain verification failed"
**Solution:** Double-check DNS records, wait for propagation (up to 48h)

### Issue: "Module not found" errors
**Solution:** Clear build cache: Vercel Dashboard → Deployments → ... → Redeploy

### Issue: Stripe webhooks not working
**Solution:** 
1. Check webhook endpoint URL in Stripe
2. Verify `STRIPE_WEBHOOK_SECRET` in Vercel
3. Check Vercel function logs for webhook errors

---

## 📝 DEPLOYMENT CHECKLIST

### Pre-Deployment
- [ ] Local build succeeds (`npm run build`)
- [ ] All TypeScript errors resolved
- [ ] Tests pass (`npm test`)
- [ ] Environment variables documented

### Vercel Configuration
- [ ] All environment variables added to Vercel
- [ ] Build settings configured
- [ ] Git integration connected
- [ ] Production branch set

### Domain Setup
- [ ] Domain added in Vercel
- [ ] DNS records configured
- [ ] SSL certificate provisioned
- [ ] Domain verified

### External Services
- [ ] Supabase redirect URLs updated
- [ ] Stripe webhook endpoint created
- [ ] New Stripe webhook secret added to Vercel

### Post-Deployment
- [ ] Homepage loads correctly
- [ ] Authentication flow works
- [ ] API routes responding
- [ ] Chat functionality working
- [ ] Payment flow functional
- [ ] Auto-deploy tested with a commit

---

## 🆘 NEXT STEPS - ACTION REQUIRED

### IMMEDIATE ACTIONS:

1. **Run TypeScript Check:**
   ```powershell
   npx tsc --noEmit
   ```
   **👉 PASTE THE FULL OUTPUT IN YOUR NEXT MESSAGE**

2. **Attempt Build:**
   ```powershell
   npm run build
   ```
   **👉 PASTE THE FULL OUTPUT IN YOUR NEXT MESSAGE**

3. **Check Your Vercel Settings:**
   - Login to Vercel Dashboard
   - Go to your project
   - **👉 PASTE:** Screenshot or text of current settings

4. **Check Your Domain Provider:**
   - **👉 TELL ME:** Who is your domain provider? (Namecheap, GoDaddy, Cloudflare, etc.)
   - **👉 PASTE:** Current DNS records for whythis.space

5. **Current Deployment Status:**
   - Have you already attempted to deploy to Vercel? Yes/No
   - If yes: **👉 PASTE:** The build logs from Vercel

---

## 📞 SUPPORT

Once you provide the above information, I will:
1. ✅ Fix all TypeScript/build errors
2. ✅ Configure your Vercel project correctly
3. ✅ Set up DNS properly for whythis.space
4. ✅ Verify SSL certificate
5. ✅ Test production deployment end-to-end
6. ✅ Set up auto-deploy workflow
7. ✅ Implement production best practices

**Let's get your app live! 🚀**
