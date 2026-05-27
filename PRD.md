# Product Requirements Document: Clothing Condition Grader

## Introduction/Overview

Resellers (thrift flippers, Poshmark/Depop sellers, eBay clothing vendors) need to quickly and accurately grade clothing and shoe condition to price items competitively. Manual grading is time-consuming and inconsistent, especially for high-volume sellers processing dozens of items daily.

This tool analyzes 3 photos of a clothing item or shoe, assigns a condition grade (A/B/C/D), and suggests a resale price based on the condition grade and eBay sold listings data.

**Problem it solves:** Eliminates guesswork in condition grading and pricing, speeds up listing workflow, reduces underpricing or overpricing that leads to dead inventory or buyer disputes.

**Goal:** Enable resellers to grade and price 10+ items in the time it currently takes to research and grade 1-2 items manually.

---

## Goals

1. Accurately grade clothing/shoe condition from 3 photos with >80% user acceptance rate
2. Provide price suggestions within 15% of actual sold listing averages for similar items
3. Process a single item (3 photos uploaded → grade + price returned) in under 10 seconds
4. Convert 20% of free-tier users to paid within 30 days
5. Support 100+ items graded per day per paid user without performance degradation

---

## User Stories

**As a thrift store reseller:**
- I want to photograph a jacket from front, back, and tag/damage close-up, so I can get an instant condition grade and price range
- I want to override the AI grade if I disagree, so I maintain control over my listings
- I want to see a confidence warning when the AI is uncertain, so I know when to manually inspect more carefully

**As a Poshmark seller:**
- I want accurate pricing based on real eBay sold data, so I don't leave money on the table or overprice items
- I want to batch-process 20 items in one session, so I can list my entire haul efficiently

**As a casual reseller (free tier):**
- I want to grade 3 items/month for free, so I can evaluate if the tool is accurate before committing to paid
- I want the full experience (grade + pricing), so I understand the complete value proposition

---

## Functional Requirements

### Photo Upload & Processing

1. The system must allow users to upload exactly 3 photos per item in a single batch
2. The system must accept JPEG, PNG, and HEIC formats up to 10MB per photo
3. The system must display upload progress and confirm when all 3 photos are received
4. The system must reject submissions with fewer than 3 photos and prompt user to add missing photos
5. The system must associate all 3 photos with a single grading request (no accidental mixing of items)

### Condition Grading

6. The system must analyze photos using Claude vision API to detect:
   - Visible wear (pilling, fading, discoloration)
   - Structural damage (holes, tears, missing buttons, broken zippers)
   - Stains, marks, or odor indicators (yellowing, discoloration patterns)
   - Overall item cleanliness and presentation
7. The system must assign one of four grades:
   - **Grade A (Like New):** No visible wear, pristine condition, could pass as new
   - **Grade B (Excellent):** Minor wear, no defects, very good condition
   - **Grade C (Good):** Noticeable wear but fully functional, some cosmetic issues
   - **Grade D (Fair):** Significant wear, visible damage, still wearable but flawed
8. The system must calculate an internal confidence score (0-100%) for each grade
9. The system must display a "Low Confidence - Review Carefully" badge when confidence is below 75%
10. The system must NOT display confidence percentage when ≥75% (clean UI, no clutter)

### Price Suggestion

11. The system must query eBay API for sold listings matching the item category (e.g., "men's denim jacket," "Nike Air Max shoes")
12. The system must filter sold listings by condition grade when available in eBay data
13. The system must calculate suggested price as the median of the last 20 sold listings for similar items in the assigned grade
14. The system must display price as a range (e.g., "$25-$35") representing 25th to 75th percentile of sold listings
15. The system must indicate when insufficient eBay data exists (fewer than 10 sold listings) and suggest manual research

### User Override & Feedback

16. The system must allow users to override the AI-assigned grade via dropdown (A/B/C/D selection)
17. The system must recalculate price suggestion immediately when grade is overridden
18. The system must track all overrides (original AI grade vs. user-selected grade) for accuracy improvement
19. The system must allow users to mark a result as "helpful" or "not helpful" (simple thumbs up/down)

### Freemium & Usage Limits

20. Free tier users must receive 3 full grades/month (condition + pricing included)
21. The system must display remaining free grades in the UI header
22. The system must block new grades when free limit is reached and show upgrade prompt
23. Paid users ($10 for 50 grades) must have their grade count reset upon purchase
24. The system must track grade usage per user per billing cycle
25. The system must allow users to purchase additional grade packs without subscription (e.g., $20 for 150 grades)

### MVP Scope (1 Week Build)

26. The system must support clothing and shoes only (no electronics, collectibles, or other categories)
27. The system must require manual text input for item type (e.g., "men's jacket," "women's sneakers") — no auto-detection in MVP
28. The system must use a single Claude API call per item (all 3 photos sent together in one request)
29. The system must cache eBay API results for identical queries to reduce API costs

---

## Non-Goals (Out of Scope for MVP)

- **Automatic item recognition:** User must manually specify item type (e.g., "women's jeans"). No computer vision to auto-detect category.
- **Multi-category support:** Electronics, collectibles, furniture, etc. are out of scope. Clothing and shoes only.
- **Batch upload UI:** Users process one item at a time. No bulk upload of 50 items in MVP.
- **Advanced eBay filtering:** No filtering by brand, size, color, or exact model in MVP. Generic category matching only.
- **Mobile app:** Web-only for MVP. Responsive design for mobile browsers is sufficient.
- **User accounts with history:** No saved grading history or item library. Users can download results as CSV/PDF for their own records.
- **Integration with listing platforms:** No auto-populate to Poshmark/eBay listings. Users copy/paste grade and price manually.

---

## Design Considerations

### UI Flow

1. **Landing page:** Headline ("Grade Your Thrift Finds in Seconds"), 3-step explainer, CTA to start grading
2. **Upload screen:** 
   - 3 photo slots labeled "Front View," "Back View," "Close-Up (Tag/Damage)"
   - Drag-and-drop or click to upload
   - Text input: "What type of item is this?" (e.g., "men's denim jacket")
3. **Results screen:**
   - Large grade badge (A/B/C/D with color coding: A=green, B=blue, C=yellow, D=red)
   - Price range display ("Suggested Price: $25-$35")
   - Low confidence badge (if <75%): yellow warning icon + "Review carefully"
   - Override dropdown: "Change grade to:" [A/B/C/D]
   - Feedback buttons: 👍 Helpful / 👎 Not Helpful
   - "Grade Another Item" CTA
4. **Upgrade prompt (for free users at limit):**
   - "You've used all 3 free grades this month"
   - Pricing tiers: $10 for 50 grades, $20 for 150 grades
   - "Start Fresh Next Month" (shows reset date)

### Visual Style

- Clean, minimal interface (avoid clutter that undermines trust)
- Large, bold grade badges (immediately scannable)
- eBay-style color scheme (blue/yellow accents) to signal familiarity for resellers
- Mobile-first responsive design (many resellers work from phones while thrifting)

---

## Technical Considerations

### APIs & Dependencies

- **Claude Vision API:** Send all 3 photos + item type in a single API call. Prompt must instruct Claude to grade based on front/back/close-up perspectives.
- **eBay API (Finding API or Browse API):** Query sold listings by keyword + condition filter. Rate limits: 5,000 calls/day for sandbox, 100,000/day for production.
- **Image storage:** Temporarily store uploaded photos in memory or S3 for the duration of the request. Delete immediately after grading (no persistent storage in MVP).
- **Database:** Track user grade usage, overrides, and feedback. PostgreSQL or similar.

### Performance Constraints

- Claude API response time: 3-8 seconds for vision analysis (acceptable for MVP)
- eBay API response time: 1-3 seconds (cache aggressively)
- Total turnaround: <10 seconds from upload to results

### Cost Estimates (per grade)

- Claude API: ~$0.05-$0.10 per vision request (3 images)
- eBay API: ~$0.01 per query (negligible with caching)
- Total cost per grade: ~$0.06-$0.11
- At $10 for 50 grades ($0.20/grade), gross margin = 45-70%

### Error Handling

- If eBay API returns no results: Display "Insufficient data - manual research recommended"
- If Claude API fails: Retry once, then show error message "Grading failed - try again"
- If user uploads wrong file type: Display format requirements before blocking upload

---

## Success Metrics

### Accuracy Metrics
- **User override rate <20%:** If >20% of users override AI grades, accuracy is insufficient
- **"Helpful" rating >80%:** If thumbs-up rate drops below 80%, grading quality needs improvement

### Business Metrics
- **Free-to-paid conversion rate >20%:** Within 30 days of first free grade
- **Paid user retention >60% at 60 days:** Users repurchase grade packs or remain active
- **Average grades per paid user >30/month:** Indicates tool is core to their workflow

### Product Metrics
- **Processing time <10 seconds per item:** 95th percentile response time
- **API uptime >99.5%:** Excluding planned maintenance

---

## Open Questions

1. **Should we auto-detect item type from photos instead of requiring manual input?** (Adds complexity but improves UX — consider for v2)
2. **How do we handle brand-name items where brand reputation affects price?** (e.g., vintage Levi's vs. generic jeans — currently out of scope, but users will ask)
3. **Should we allow users to specify condition in their input (e.g., "men's jacket, has small stain on sleeve") to improve accuracy?** (May reduce confidence issues but adds friction)
4. **Do we need a "Report Inaccurate Grade" feature beyond thumbs down?** (For collecting detailed feedback on failure modes)
5. **Should free tier reset monthly or after 30 days from signup?** (Monthly is simpler, 30-day rolling is fairer)

---

## Target Audience (Developer Context)

This PRD is written for a junior developer implementing the MVP. Key assumptions:

- You have basic experience with REST APIs (calling Claude and eBay APIs)
- You understand multipart form uploads for handling image files
- You can build a simple responsive web UI (React or similar framework)
- You may need to reference Claude API docs for vision prompts and eBay API docs for query syntax

**Implementation priority:**
1. Build upload UI and item type input
2. Integrate Claude vision API with hardcoded grading prompt
3. Add eBay API integration with basic keyword search
4. Implement grade override and recalculation logic
5. Add freemium limits and usage tracking
6. Polish results UI and confidence badge

**Out of scope for you:** Payment processing integration (handled separately), user authentication system (simplified for MVP — use magic links or email-based sessions).
