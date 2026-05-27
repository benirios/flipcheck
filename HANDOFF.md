# HypeChecker — Handoff Document

**Date:** May 27, 2026  
**Repo:** https://github.com/benirios/flipcheck  
**Stack:** Next.js 16.2.6 · Drizzle ORM · Supabase (DB + Storage) · Clerk Auth · OpenRouter (Gemini 2.5 Flash)

---

## What this app does

AI-powered clothing condition grader for resellers. User uploads 3 photos of a garment or shoe, describes the item, optionally enters the price they paid. The app returns:
- Condition grade (A/B/C/D)
- Confidence level
- Estimated resale price based on Vinted, Depop, Poshmark, Vestiaire Collective
- Profit margin (if price paid was entered)
- Specific wear indicators from the photos

Grades are saved to a dashboard where the user can manage inventory (mark as sold, trash, restore, permanently delete).

---

## How it diverges from PLAN.md

The original plan (`PLAN.md`) was written before build started. Several decisions changed:

| Plan | Actual | Reason |
|---|---|---|
| Magic link auth (Resend + JWT) | **Clerk** | Faster, handles edge cases (rate limit, token expiry, social login) |
| Claude Sonnet (Anthropic) | **Gemini 2.5 Flash via OpenRouter** | Cheaper per call, multimodal, same quality |
| Neon DB | **Supabase Postgres** | Supabase provides both DB and Storage in one project |
| No image storage ("in-memory only") | **Supabase Storage** | Images persist, shown in dashboard and results |
| eBay API for pricing | **AI-generated price** | eBay API requires approval; AI estimate is faster and good enough for MVP |
| eBay cache (Redis) | **Upstash Redis wired but unused** | eBay disabled; cache infra exists for future use |
| `lib/claude.ts` | `lib/openrouter.ts` | Wraps OpenAI-compatible client pointed at OpenRouter |

---

## Current State: What Is Done

### Auth
- Clerk handles all auth (`@clerk/nextjs`)
- Routes protected in `middleware.ts`: `/dashboard`, `/grade`, `/api/grade`, `/api/usage`
- First login auto-creates a DB user row via `lib/auth.ts` (`onConflictDoUpdate` handles duplicate emails)
- Sign-out redirects to landing page (`/`)
- Clerk appearance fully themed to match dark UI

### Database (Supabase Postgres + Drizzle)
Schema in `lib/db/schema.ts`. Tables:

**`users`** — clerkId, email, createdAt  
**`sessions`** — reserved, not used (Clerk handles sessions)  
**`grade_packs`** — free/paid grade allocation per user (infrastructure ready, not enforced yet)  
**`grades`** — full grade record with all fields  
**`ebay_cache`** — reserved for future pricing cache  

`grades` columns:
```
id, userId, itemType, aiGrade, userGrade, confidence,
priceLow, priceHigh, ebayListingsCount,
wearIndicators (text[]), identifiedModel,
aiPrice, pricePaid, feedback, status, category,
imageUrls (text[]), createdAt
```

Column `price_paid` was added via direct SQL (drizzle-kit push had a parsing bug with this migration).

### AI Grading Pipeline (`lib/openrouter.ts`)
- Model: `google/gemini-2.5-flash` via OpenRouter
- Sends all 3 images as base64 in a single call
- Returns structured JSON validated by Zod: `grade`, `confidence`, `wear_indicators`, `identified_model`, `ai_price`
- If user entered `pricePaid`, it's included in the prompt context so the AI factors it in
- Retries once on failure
- Pricing grounded in: Vinted, Depop, Poshmark, Vestiaire Collective sold prices (not retail)

### Image Upload & Storage (`lib/storage.ts`)
- 3 photos uploaded to Supabase Storage bucket `grade-images`
- Path: `{gradeId}/photo1.jpg`, `photo2.jpg`, `photo3.jpg`
- Public URLs stored in `grades.image_urls`
- Upload is non-fatal — grade saves even if upload fails
- `next.config.ts` has `remotePatterns` for the Supabase hostname
- **Note:** The `grade-images` bucket must exist in the Supabase dashboard and be set to public

### Grade Form (`app/grade/page.tsx`)
- 3 photo slots (drag-and-drop + click, HEIC supported via `heic2any`)
- "What is this?" text input (brand + category)
- "Price Paid" optional number input with `$` prefix
- Submit disabled until all 3 photos filled + item type entered
- Spinner + "Analyzing…" state during AI call
- Redirects to `/grade/{id}` on success

### Grade Results (`app/grade/[id]/page.tsx` + `components/ResultsClient.tsx`)
- Grade badge (A/B/C/D with color)
- Estimated resale price
- Profit/loss in green/red if price paid was entered (`+$X profit · paid $Y`)
- Confidence badge (shows warning below 75%)
- Photo grid (3 images, click to open full-size)
- Item name + identified model
- Wear indicators list
- Grade override buttons (A/B/C/D) — saves to DB via `/api/grade/[id]/override`
- Thumbs up/down feedback — saves via `/api/grade/[id]/feedback`
- Responsive: smaller padding/font on mobile

### Dashboard (`app/dashboard/page.tsx` + `components/DashboardClient.tsx`)
3-panel layout, fully responsive:

| Breakpoint | Layout |
|---|---|
| `< 768px` (mobile) | Single panel. List by default. Tapping item → reader. Back arrow returns to list. Filter tabs + search in list. "Grade" button in top bar. |
| `768–1024px` (tablet) | Sidebar hidden. List (w-72) + reader side by side. Filter tabs above list. |
| `1024px+` (desktop) | Full 3-panel: sidebar + list + reader. |

Features:
- **Sidebar** (desktop): All Grades, Sold, Trash + category filters (Clothing, Shoes, Accessories, Outerwear)
- **List panel**: shows grade, price, profit/loss inline per item
- **Reader panel**: item header, photo strip, AI analysis block (with profit), wear notes, grade display, attachment stub
- **Toolbar actions**: Mark sold (toggle), Trash; for trashed items: Restore, Delete permanently
- **Permanent delete**: navigates to adjacent item in current filtered view after deletion
- **Search**: filters by item type and identified model

### API Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/grade` | POST | Upload 3 photos → AI grade → store → return gradeId |
| `/api/grade/[id]/override` | PATCH | Update userGrade |
| `/api/grade/[id]/feedback` | POST | Save thumbs up/down |
| `/api/grade/[id]/status` | PATCH | Change status (active/sold/starred/archived/trashed) |
| `/api/grade/[id]/delete` | DELETE | Hard-delete grade owned by user |
| `/api/usage` | GET | Return remaining grades (quota disabled, returns unlimited) |

### Pages

| Route | Description |
|---|---|
| `/` | Landing page with hero, features, pricing section |
| `/auth/login` | Clerk-hosted sign in/up |
| `/grade` | Photo upload + item form |
| `/grade/[id]` | Grade results |
| `/dashboard` | Grade history management |
| `/upgrade` | Pricing tiers (UI only, payments not wired) |

### Landing Page (`components/LandingPage.tsx`)
- Hero with animated headline
- Feature breakdown
- Pricing section (3 tiers: Free, Pro, Unlimited) with animated cards
- Liquid glass card treatment in CSS
- Fully responsive (pricing cards swipe horizontally on mobile)

---

## What Is NOT Done (Blocking Production)

### 1. Clerk Production Keys
Current keys are **development** (`pk_test_`, `sk_test_`). Clerk dev mode shows a "Development mode" banner on every page and has limits.

**Fix:**
1. Go to [clerk.com](https://clerk.com) → Create production instance
2. Add your production domain
3. Replace in deployment env vars:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` → `pk_live_...`
   - `CLERK_SECRET_KEY` → `sk_live_...`

### 2. Quota System Disabled
Every user can grade unlimited items. Each call costs real money (~$0.01–0.02 via OpenRouter). Code is written in `lib/usage.ts` but commented out in `app/api/grade/route.ts`.

**Fix:** Uncomment the quota check blocks in `app/api/grade/route.ts` (3 commented blocks clearly marked). Test with a fresh user that hits the free limit and is redirected to `/upgrade`.

### 3. Payments Not Implemented
Upgrade page shows "Coming soon" disabled buttons. Stripe is not integrated. Without payments, there's no way for users to buy more grades even if quota is enforced.

**Fix:** Integrate Stripe Checkout. On success webhook, insert a `grade_packs` row with the purchased total and `stripePaymentId`. The usage system in `lib/usage.ts` already queries paid packs.

### 4. APP_URL is localhost
`APP_URL=http://localhost:3000` is used in OpenRouter request headers.

**Fix:** Set `APP_URL=https://yourdomain.com` in production env vars.

---

## What Is NOT Done (Post-Launch)

- **IP rate limiting** on `/api/grade` — currently only auth-gated, no abuse protection
- **Logo** — `public/logo.png` has a white background, invisible on dark UI; needs transparent PNG
- **Grade export** — "attachment" stub in dashboard reader panel is not functional
- **Email notifications** — Resend API key is in env but nothing uses it
- **eBay pricing** — infrastructure stubbed (`lib/serpapi.ts`, `lib/cache.ts`) but disabled
- **Starred view** — nav item exists but `status === "starred"` is never set (no star button)
- **Grade pack admin** — no way to grant paid packs manually without DB access
- **`proxy.ts`** — duplicate of `middleware.ts`, dead file, safe to delete

---

## Environment Variables (Production Checklist)

```bash
# Database
DATABASE_URL=                        # Supabase Postgres (Transaction pooler, port 6543)

# Supabase Storage
SUPABASE_URL=                        # https://[ref].supabase.co
SUPABASE_SERVICE_ROLE_KEY=           # From Supabase → Settings → API

# AI
OPENROUTER_API_KEY=                  # sk-or-v1-...

# Auth (replace with production keys)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=   # pk_live_...
CLERK_SECRET_KEY=                    # sk_live_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/auth/login
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/auth/login
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard

# App
APP_URL=                             # https://yourdomain.com

# Optional (wired but unused)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
RESEND_API_KEY=
JWT_SECRET=
SERPAPI_KEY=
```

---

## Supabase Setup Checklist

- [ ] `grade-images` bucket exists in Storage
- [ ] Bucket is set to **Public**
- [ ] RLS policies allow service role to upload
- [ ] `grades` table has `price_paid numeric(8,2)` column (added via SQL, not migration)
- [ ] `image_urls text[]` column exists on `grades`

---

## Key Files Map

```
lib/
  auth.ts          — getSessionUser() wraps Clerk + auto-creates DB user
  db/schema.ts     — Drizzle schema (single source of truth for DB shape)
  db/index.ts      — postgres driver client
  openrouter.ts    — AI grading: prompt, Zod schema, retry logic
  storage.ts       — Supabase Storage upload helper
  usage.ts         — Free/paid grade pack logic (ready but not enforced)
  cache.ts         — Upstash Redis helpers (ready but unused)

app/
  middleware.ts    — Clerk route protection
  layout.tsx       — ClerkProvider + dark theme variables
  page.tsx         — Landing page (renders LandingPage component)
  grade/page.tsx   — Upload form
  grade/[id]/page.tsx  — Results page (server component, passes data to ResultsClient)
  dashboard/page.tsx   — Dashboard (server component, passes grades to DashboardClient)
  upgrade/page.tsx     — Pricing tiers (UI only)
  api/grade/route.ts   — Core grading endpoint (quota checks are commented out here)

components/
  LandingPage.tsx      — Full landing page with pricing section
  DashboardClient.tsx  — 3-panel dashboard (all state lives here)
  ResultsClient.tsx    — Grade results with override + feedback
  PhotoUploadGrid.tsx  — 3-slot upload grid
  PhotoUploadSlot.tsx  — Individual drag-drop slot with HEIC support
  GradeBadge.tsx       — A/B/C/D colored badge
  ConfidenceBadge.tsx  — Low-confidence warning indicator
  UsageIndicator.tsx   — "X grades remaining" header widget
```

---

## Recommended Next Steps (in order)

1. **Replace Clerk keys** with production instance — removes dev banner, unblocks launch
2. **Set APP_URL** to production domain in env vars
3. **Re-enable quota** — uncomment 3 blocks in `app/api/grade/route.ts`
4. **Integrate Stripe** — Checkout session on `/upgrade` buttons, webhook inserts `grade_packs` row
5. **Add rate limiting** — Upstash Redis is already wired; use `@upstash/ratelimit` on `/api/grade`
6. **Replace logo** — transparent-background PNG to `public/logo.png`
7. **Delete `proxy.ts`** — dead file (duplicate of middleware.ts)
