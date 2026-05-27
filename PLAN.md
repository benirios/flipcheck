# PLAN.md — Clothing Condition Grader MVP

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js 14 (App Router) | API routes + UI in one repo, Vercel-native, server components cut JS bundle |
| Language | TypeScript | Type safety on API response shapes (Claude, eBay) |
| Styling | Tailwind CSS | Fast responsive layout, mobile-first out of box |
| AI | Anthropic SDK (`claude-sonnet-4-6`) | Vision + structured JSON output, single call for 3 photos |
| eBay | eBay Browse API | Sold listings search, free tier 100k calls/day |
| Database | PostgreSQL via Neon (serverless) | Free tier, no connection pooling headache, serverless-safe |
| ORM | Drizzle ORM | Lightweight, type-safe, no heavy migrations |
| Cache | Upstash Redis | eBay query cache, serverless-compatible, free tier |
| Auth | Resend + magic link (custom) | No auth complexity; email → JWT cookie, done |
| Image handling | In-memory buffer + sharp | HEIC conversion client-side via `heic2any`, no S3 needed |
| Deployment | Vercel | Zero-config Next.js, env vars, edge functions |
| Payments | Stripe (stub) | Out of MVP scope per PRD; DB columns reserved, logic stubbed |

---

## Database Schema

```sql
-- users
id          uuid PK
email       text UNIQUE NOT NULL
created_at  timestamptz DEFAULT now()

-- sessions (magic link auth)
id          uuid PK
user_id     uuid FK → users.id
token       text UNIQUE NOT NULL  -- hashed
expires_at  timestamptz NOT NULL
created_at  timestamptz DEFAULT now()

-- grade_packs
id          uuid PK
user_id     uuid FK → users.id
total       int NOT NULL      -- 3 (free) | 50 | 150
used        int DEFAULT 0
period_start timestamptz NOT NULL  -- for free tier monthly reset
purchased_at timestamptz DEFAULT now()
stripe_payment_id text          -- stub for later

-- grades
id          uuid PK
user_id     uuid FK → users.id
item_type   text NOT NULL     -- "men's denim jacket"
ai_grade    char(1) NOT NULL  -- A/B/C/D
user_grade  char(1)           -- override, nullable
confidence  int NOT NULL      -- 0-100
price_low   numeric(8,2)
price_high  numeric(8,2)
ebay_listings_count int
feedback    smallint          -- 1 = helpful, -1 = not helpful, null = no feedback
created_at  timestamptz DEFAULT now()

-- ebay_cache
query_key   text PK           -- md5(normalized query string)
result      jsonb NOT NULL
cached_at   timestamptz NOT NULL
expires_at  timestamptz NOT NULL  -- cached_at + 6h
```

---

## Project Structure

```
hypechecker/
├── app/
│   ├── page.tsx                  # Landing page
│   ├── grade/
│   │   ├── page.tsx              # Upload + item type input
│   │   └── [id]/page.tsx         # Results screen
│   ├── auth/
│   │   ├── login/page.tsx        # Magic link request form
│   │   └── verify/page.tsx       # Token verification
│   ├── upgrade/page.tsx          # Paywall screen
│   └── api/
│       ├── grade/route.ts        # POST: process 3 photos → grade + price
│       ├── grade/[id]/override/route.ts   # PATCH: user grade override
│       ├── grade/[id]/feedback/route.ts   # POST: thumbs up/down
│       ├── auth/send/route.ts    # POST: send magic link email
│       ├── auth/verify/route.ts  # GET: verify token → set cookie
│       └── ebay/search/route.ts  # internal: eBay query (cached)
├── lib/
│   ├── claude.ts                 # Anthropic SDK wrapper + grading prompt
│   ├── ebay.ts                   # eBay Browse API wrapper
│   ├── cache.ts                  # Upstash Redis helpers
│   ├── db/
│   │   ├── schema.ts             # Drizzle schema
│   │   └── index.ts              # DB client
│   ├── auth.ts                   # Magic link generation, JWT cookie
│   └── usage.ts                  # Grade count check + decrement
├── components/
│   ├── PhotoUploadSlot.tsx       # Single photo slot (drag/drop + click)
│   ├── PhotoUploadGrid.tsx       # 3-slot grid with labels
│   ├── GradeBadge.tsx            # A/B/C/D badge with color coding
│   ├── PriceDisplay.tsx          # "$25–$35" range display
│   ├── ConfidenceBadge.tsx       # Low-confidence warning
│   ├── GradeOverride.tsx         # Dropdown to change grade
│   ├── FeedbackButtons.tsx       # Thumbs up/down
│   ├── UsageIndicator.tsx        # "X grades remaining" in header
│   └── UpgradePrompt.tsx         # Paywall modal/page
└── middleware.ts                 # Auth guard on /grade routes
```

---

## Implementation Plan (7 Days)

### Day 1 — Project Bootstrap + DB

**Tasks:**
1. `npx create-next-app@latest hypechecker --typescript --tailwind --app`
2. Install deps: `drizzle-orm`, `@neondatabase/serverless`, `drizzle-kit`, `@upstash/redis`, `@anthropic-ai/sdk`, `sharp`, `resend`, `jose`
3. Set up Neon DB, run schema migrations via `drizzle-kit push`
4. Set up Upstash Redis instance
5. `.env.local`: `DATABASE_URL`, `ANTHROPIC_API_KEY`, `EBAY_APP_ID`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RESEND_API_KEY`, `JWT_SECRET`, `APP_URL`
6. Build `lib/db/schema.ts` + `lib/db/index.ts`
7. Build `lib/usage.ts` (check remaining grades, decrement, free tier reset logic)

**Deliverable:** DB connected, usage logic tested via unit test.

---

### Day 2 — Upload UI

**Tasks:**
1. Landing page (`app/page.tsx`): headline, 3-step explainer, CTA → `/grade`
2. `PhotoUploadSlot.tsx`: drag-and-drop zone, click-to-open file picker, preview thumbnail, remove button, accept `image/jpeg,image/png,image/heic`
3. `PhotoUploadGrid.tsx`: 3 slots labeled "Front View" / "Back View" / "Close-Up (Tag/Damage)"
4. Client-side HEIC → JPEG conversion via `heic2any` before upload
5. Item type text input with placeholder "e.g. men's denim jacket"
6. Submit button: disabled until all 3 slots filled + item type not empty
7. Upload progress: show spinner per slot, confirm checkmark when received
8. Reject <3 photos: inline validation message

**Deliverable:** Upload form works, sends `multipart/form-data` with 3 files + `itemType`.

---

### Day 3 — Claude Vision Integration

**Tasks:**
1. `lib/claude.ts`:
   - Accept 3 image buffers + itemType
   - Convert images to base64
   - Single API call: `claude-sonnet-4-6`, model supports vision
   - Structured prompt (see below)
   - Parse JSON response → `{ grade, confidence, reasoning }`
2. `app/api/grade/route.ts`:
   - Parse multipart form (use `formidable` or native Next.js `request.formData()`)
   - Validate: exactly 3 files, valid types, <10MB each
   - Check user grade quota via `usage.ts` (block if 0 remaining)
   - Call `lib/claude.ts`
   - Store grade result in DB, decrement usage
   - Return grade ID + result JSON
3. Error handling: retry once on Claude failure, return structured error

**Claude Prompt (in `lib/claude.ts`):**
```
You are a clothing condition grader for resellers. Analyze these 3 photos of a ${itemType}:
- Photo 1: Front view
- Photo 2: Back view  
- Photo 3: Close-up (tag/damage area)

Grade the item condition:
- A (Like New): No visible wear, pristine
- B (Excellent): Minor wear, no defects
- C (Good): Noticeable wear, some cosmetic issues, fully functional
- D (Fair): Significant wear, visible damage, still wearable

Respond ONLY with valid JSON:
{
  "grade": "A" | "B" | "C" | "D",
  "confidence": <0-100 integer>,
  "wear_indicators": ["list", "of", "detected", "issues"]
}
```

**Deliverable:** End-to-end: upload 3 photos → get grade in DB → API returns grade.

---

### Day 4 — eBay API Integration + Caching

**Tasks:**
1. Register eBay developer account, get Browse API credentials
2. `lib/ebay.ts`:
   - Query: `GET /buy/browse/v1/item_summary/search?q={itemType}&filter=buyingOptions:FIXED_PRICE,conditionIds:{ebayCondition}&limit=50`
   - Map grade → eBay condition IDs: A→1000 (New), B→3000 (Very Good), C→5000 (Good), D→7000 (Acceptable)
   - Filter to sold listings (use `completedItems` filter or Finding API `findCompletedItems`)
   - Extract last 20 prices, compute 25th/50th/75th percentile
   - Return `{ priceLow, priceHigh, listingsCount }`
3. `lib/cache.ts`:
   - Cache key: `md5(itemType + grade)` — normalize to lowercase, strip extra spaces
   - TTL: 6 hours
   - Store/retrieve from Upstash Redis
4. Wire into `app/api/grade/route.ts`: after Claude grade, query eBay (cached), update DB row with price data
5. Handle insufficient data (<10 listings): set `listingsCount`, frontend shows warning

**Deliverable:** Grade result includes price range from real eBay data.

---

### Day 5 — Results Screen + Grade Override + Feedback

**Tasks:**
1. `app/grade/[id]/page.tsx` (server component, fetch grade from DB by ID):
   - `GradeBadge`: A=green, B=blue, C=yellow, D=red, large bold text
   - `PriceDisplay`: "Suggested Price: $25–$35" or "Insufficient data" message
   - `ConfidenceBadge`: show yellow warning only if confidence <75%
   - `GradeOverride`: dropdown A/B/C/D, triggers PATCH to `/api/grade/[id]/override`
   - `FeedbackButtons`: 👍 / 👎, POST to `/api/grade/[id]/feedback`
   - "Grade Another Item" button → `/grade`
2. `app/api/grade/[id]/override/route.ts`:
   - PATCH: update `user_grade` in DB
   - Re-fetch eBay price for new grade (cached)
   - Return updated price range
3. `app/api/grade/[id]/feedback/route.ts`:
   - POST: update `feedback` column (1 or -1)
   - Idempotent (overwrite if already set)
4. Client-side: optimistic UI for override + feedback (no page reload)

**Deliverable:** Full results screen, override works, feedback tracked.

---

### Day 6 — Auth + Freemium Gates

**Tasks:**
1. `lib/auth.ts`:
   - `generateMagicToken()`: random 32-byte token, store hashed in `sessions` table, 15min expiry
   - `verifyToken(token)`: check hash match + not expired, return user ID
   - `setSessionCookie(userId)`: sign JWT with `jose`, set `httpOnly` cookie (7-day)
   - `getSession(request)`: verify JWT from cookie → user ID
2. `app/api/auth/send/route.ts`: POST email → lookup/create user → generate token → send email via Resend
3. `app/api/auth/verify/route.ts`: GET `?token=` → verify → set cookie → redirect to `/grade`
4. `middleware.ts`: protect `/grade/*` and `/api/grade/*`; redirect unauthenticated to `/auth/login`
5. `UsageIndicator`: header shows "X grades remaining" (fetch from DB on page load)
6. `UpgradePrompt`: shown when quota=0, display "$10 for 50 grades / $20 for 150 grades", Stripe CTA stubs (no real payment yet — "Coming Soon" or disabled button per PRD scope)
7. Free tier setup: on first login, create `grade_packs` row with `total=3`, `period_start=now()`
8. Monthly reset: in `usage.ts`, if `period_start` > 30 days ago and user is free tier, reset `used=0`, update `period_start`

**Deliverable:** Auth works, quota enforced, upgrade screen visible.

---

### Day 7 — Polish + Deploy

**Tasks:**
1. Mobile-first responsive pass: test all screens at 375px, 768px, 1280px
2. Loading states: skeleton on results screen while grade processes, disable submit during in-flight request
3. Error boundaries: graceful UI for Claude failure, eBay failure, network errors
4. Meta tags + favicon
5. Environment variables → Vercel project settings
6. Deploy to Vercel: `vercel --prod`
7. Smoke test full flow on prod: sign up → upload 3 photos → get grade → override → feedback → hit limit → see upgrade prompt
8. Check p95 response time vs. <10s target

**Deliverable:** Live URL, end-to-end smoke tested.

---

## API Contracts

### POST /api/grade
**Request:** `multipart/form-data`
- `photo1`, `photo2`, `photo3`: image files
- `itemType`: string

**Response 200:**
```json
{
  "gradeId": "uuid",
  "grade": "B",
  "confidence": 82,
  "priceLow": 25.00,
  "priceHigh": 35.00,
  "listingsCount": 18,
  "wearIndicators": ["minor pilling on cuffs"]
}
```

**Response 402:** `{ "error": "quota_exceeded", "upgradeUrl": "/upgrade" }`
**Response 422:** `{ "error": "invalid_input", "message": "..." }`

---

### PATCH /api/grade/[id]/override
**Request:** `{ "grade": "A" | "B" | "C" | "D" }`
**Response 200:** `{ "priceLow": 45.00, "priceHigh": 60.00, "listingsCount": 12 }`

---

### POST /api/grade/[id]/feedback
**Request:** `{ "feedback": 1 | -1 }`
**Response 200:** `{ "ok": true }`

---

## Risk & Mitigation

| Risk | Mitigation |
|---|---|
| Claude response not valid JSON | Wrap in try/catch, retry once, use `zod` to validate schema |
| eBay API returns 0 sold listings | Show "manual research" message, don't block grade display |
| HEIC files on Android (rare) | `heic2any` handles conversion client-side before upload |
| 10s timeout on Vercel hobby | Upgrade to Vercel Pro (60s functions) or use streaming response |
| Free tier abuse (multiple emails) | Rate limit `/api/auth/send` by IP (1 magic link/min) |
| eBay API key rate limit | Cache aggressively (6h TTL), 100k/day limit won't be hit in MVP |

---

## Environment Variables Checklist

```
DATABASE_URL=            # Neon postgres connection string
ANTHROPIC_API_KEY=       # Claude API key
EBAY_APP_ID=             # eBay Browse API client ID
EBAY_CLIENT_SECRET=      # eBay OAuth secret
UPSTASH_REDIS_REST_URL=  # Upstash Redis URL
UPSTASH_REDIS_REST_TOKEN=# Upstash Redis token
RESEND_API_KEY=          # Resend email API key
JWT_SECRET=              # 32+ char random string for session JWTs
APP_URL=                 # https://yourdomain.vercel.app
```

---

## Dependencies (package.json additions)

```json
{
  "dependencies": {
    "@anthropic-ai/sdk": "latest",
    "@neondatabase/serverless": "latest",
    "@upstash/redis": "latest",
    "drizzle-orm": "latest",
    "heic2any": "latest",
    "jose": "latest",
    "resend": "latest",
    "sharp": "latest",
    "zod": "latest"
  },
  "devDependencies": {
    "drizzle-kit": "latest"
  }
}
```
