import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { gradeClothing } from "@/lib/openrouter";
import { checkGradeRateLimit } from "@/lib/ratelimit";
// import { getPricing, type PriceResult } from "@/lib/serpapi";
// import { makeCacheKey, cacheGet, cacheSet } from "@/lib/cache";
import { db } from "@/lib/db";
import { grades } from "@/lib/db/schema";
import { uploadGradeImages } from "@/lib/storage";
// import { decrementGrade, getRemainingGrades } from "@/lib/usage";

function detectCategory(itemType: string, identifiedModel?: string | null): string {
  const t = `${itemType} ${identifiedModel ?? ""}`.toLowerCase();
  if (/shoe|sneaker|boot|trainer|runner|jordan|yeezy|air force|dunk|vans|converse|loafer|heel|pump|sandal|clog/i.test(t)) return "Shoes";
  if (/jacket|coat|parka|puffer|hoodie|windbreaker|trench|blazer|fleece|anorak|vest|outerwear/i.test(t)) return "Outerwear";
  if (/bag|belt|wallet|watch|hat|cap|beanie|scarf|sunglasses|glasses|jewelry|ring|necklace|bracelet|purse/i.test(t)) return "Accessories";
  return "Clothing";
}

const VALID_MIME = new Set(["image/jpeg", "image/png", "image/heic", "image/heif"]);
const MAX_BYTES = 10 * 1024 * 1024;

function isValidImage(file: File): boolean {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return (
    VALID_MIME.has(type) ||
    name.endsWith(".heic") ||
    name.endsWith(".heif") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png")
  );
}

export async function POST(request: NextRequest) {
  // Auth
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Rate limit: 10 grades per user per hour (sliding window).
  // Checked before AI grading to avoid paying for blocked requests.
  const rl = await checkGradeRateLimit(user.id);
  if (!rl.allowed) {
    const minutesLeft = Math.ceil(rl.resetInMs / 60_000);
    console.log(`[ratelimit] user=${user.id} hit grade limit. reset in ${minutesLeft}m`);
    return NextResponse.json(
      {
        error: "rate_limited",
        message: `Rate limited. You can grade 10 items per hour. Try again in ${minutesLeft} minute${minutesLeft !== 1 ? "s" : ""}.`,
      },
      { status: 429 }
    );
  }

  // Quota check (disabled)
  // const remaining = await getRemainingGrades(user.id);
  // if (remaining <= 0) {
  //   return NextResponse.json(
  //     { error: "quota_exceeded", upgradeUrl: "/upgrade" },
  //     { status: 402 }
  //   );
  // }

  // Parse form
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "invalid_input", message: "Could not parse form data." },
      { status: 422 }
    );
  }

  const photo1 = form.get("photo1");
  const photo2 = form.get("photo2");
  const photo3 = form.get("photo3");
  const itemType = (form.get("itemType") as string | null)?.trim();
  const pricePaidRaw = (form.get("pricePaid") as string | null)?.trim();
  const pricePaid = pricePaidRaw ? parseFloat(pricePaidRaw) : null;

  if (!(photo1 instanceof File) || !(photo2 instanceof File) || !(photo3 instanceof File)) {
    return NextResponse.json(
      { error: "invalid_input", message: "All 3 photos are required." },
      { status: 422 }
    );
  }

  if (!itemType) {
    return NextResponse.json(
      { error: "invalid_input", message: "Item type is required." },
      { status: 422 }
    );
  }

  const photos = [photo1, photo2, photo3];

  for (let i = 0; i < photos.length; i++) {
    if (!isValidImage(photos[i])) {
      return NextResponse.json(
        { error: "invalid_input", message: `Photo ${i + 1}: must be JPEG, PNG, or HEIC.` },
        { status: 422 }
      );
    }
    if (photos[i].size > MAX_BYTES) {
      return NextResponse.json(
        { error: "invalid_input", message: `Photo ${i + 1} exceeds the 10 MB limit.` },
        { status: 422 }
      );
    }
  }

  // Convert to buffers
  const buffers = await Promise.all(
    photos.map((p) => p.arrayBuffer().then(Buffer.from))
  );
  const mimeTypes = photos.map((p) => p.type || "image/jpeg");

  // Claude vision call
  let gradeResult;
  try {
    gradeResult = await gradeClothing(buffers, mimeTypes, itemType, pricePaid);
  } catch (err) {
    console.error("Grading failed:", err);
    return NextResponse.json(
      { error: "grading_failed", message: "Grading failed. Please try again." },
      { status: 500 }
    );
  }

  // eBay pricing disabled
  // const cacheKey = makeCacheKey(itemType, gradeResult.grade);
  // let pricing: PriceResult | null = await cacheGet<PriceResult>(cacheKey);
  // if (!pricing) {
  //   pricing = await getPricing(itemType, gradeResult.grade);
  //   if (pricing) await cacheSet(cacheKey, pricing);
  // }

  // Decrement quota (disabled)
  // const ok = await decrementGrade(user.id);
  // if (!ok) {
  //   return NextResponse.json(
  //     { error: "quota_exceeded", upgradeUrl: "/upgrade" },
  //     { status: 402 }
  //   );
  // }

  // Generate grade ID upfront so images are stored under the right folder
  const gradeId = crypto.randomUUID();

  // Upload images to Supabase Storage (non-fatal)
  let imageUrls: string[] = [];
  try {
    imageUrls = await uploadGradeImages(gradeId, buffers, mimeTypes);
  } catch (err) {
    console.error("Image upload failed:", err);
  }

  // Persist grade with price data
  const [row] = await db
    .insert(grades)
    .values({
      id: gradeId,
      userId: user.id,
      itemType,
      aiGrade: gradeResult.grade,
      confidence: gradeResult.confidence,
      wearIndicators: gradeResult.wear_indicators,
      identifiedModel: gradeResult.identified_model ?? null,
      aiPrice: gradeResult.ai_price != null ? String(gradeResult.ai_price) : null,
      pricePaid: pricePaid != null && !isNaN(pricePaid) ? String(pricePaid) : null,
      category: detectCategory(itemType, gradeResult.identified_model),
      imageUrls: imageUrls.length > 0 ? imageUrls : null,
    })
    .returning();

  return NextResponse.json({
    gradeId: row.id,
    grade: row.aiGrade,
    confidence: row.confidence,
    wearIndicators: row.wearIndicators ?? [],
    identifiedModel: row.identifiedModel ?? null,
    aiPrice: row.aiPrice ? parseFloat(String(row.aiPrice)) : null,
  });
}
