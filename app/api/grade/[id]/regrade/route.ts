import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { checkGradeRateLimit } from "@/lib/ratelimit";
import { gradeClothing } from "@/lib/openrouter";
import { uploadGradeImages } from "@/lib/storage";
import { db } from "@/lib/db";
import { grades } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

function detectCategory(itemType: string, identifiedModel?: string | null): string {
  const t = `${itemType} ${identifiedModel ?? ""}`.toLowerCase();
  if (/shoe|sneaker|boot|trainer|runner|jordan|yeezy|air force|dunk|vans|converse|loafer|heel|pump|sandal|clog/i.test(t)) return "Shoes";
  if (/jacket|coat|parka|puffer|hoodie|windbreaker|trench|blazer|fleece|anorak|vest|outerwear/i.test(t)) return "Outerwear";
  if (/bag|belt|wallet|watch|hat|cap|beanie|scarf|sunglasses|glasses|jewelry|ring|necklace|bracelet|purse/i.test(t)) return "Accessories";
  return "Clothing";
}

const VALID_MIME = new Set(["image/jpeg", "image/png", "image/heic", "image/heif"]);
const MAX_BYTES = 10 * 1024 * 1024;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Rate limit re-grades the same as new grades (same AI cost)
  const rl = await checkGradeRateLimit(user.id);
  if (!rl.allowed) {
    const minutesLeft = Math.ceil(rl.resetInMs / 60_000);
    console.log(`[ratelimit] user=${user.id} hit regrade limit. reset in ${minutesLeft}m`);
    return NextResponse.json(
      {
        error: "rate_limited",
        message: `Rate limited. You can grade 10 items per hour. Try again in ${minutesLeft} minute${minutesLeft !== 1 ? "s" : ""}.`,
      },
      { status: 429 }
    );
  }

  const { id } = await params;

  // Verify the grade belongs to this user
  const [existing] = await db
    .select()
    .from(grades)
    .where(and(eq(grades.id, id), eq(grades.userId, user.id)))
    .limit(1);

  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid_input", message: "Could not parse form data." }, { status: 422 });
  }

  const itemType = (form.get("itemType") as string | null)?.trim();
  if (!itemType) {
    return NextResponse.json({ error: "invalid_input", message: "Item type is required." }, { status: 422 });
  }

  const pricePaidRaw = (form.get("pricePaid") as string | null)?.trim();
  const pricePaid = pricePaidRaw ? parseFloat(pricePaidRaw) : null;

  // Resolve each photo slot: new File upload takes priority, else fetch existing URL
  const buffers: Buffer[] = [];
  const mimeTypes: string[] = [];
  const newFiles: (File | null)[] = []; // track which slots have new uploads

  for (let i = 1; i <= 3; i++) {
    const file = form.get(`photo${i}`);
    const existingUrl = (form.get(`photo${i}_existing`) as string | null)?.trim();

    if (file instanceof File) {
      if (!VALID_MIME.has(file.type.toLowerCase()) && !file.name.toLowerCase().match(/\.(heic|heif|jpg|jpeg|png)$/)) {
        return NextResponse.json({ error: "invalid_input", message: `Photo ${i}: must be JPEG, PNG, or HEIC.` }, { status: 422 });
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json({ error: "invalid_input", message: `Photo ${i} exceeds 10 MB limit.` }, { status: 422 });
      }
      buffers.push(Buffer.from(await file.arrayBuffer()));
      mimeTypes.push(file.type || "image/jpeg");
      newFiles.push(file);
    } else if (existingUrl) {
      // Fetch the stored image so we can send it to the AI
      try {
        const resp = await fetch(existingUrl);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        buffers.push(Buffer.from(await resp.arrayBuffer()));
        const ct = resp.headers.get("content-type") ?? "image/jpeg";
        mimeTypes.push(ct);
        newFiles.push(null);
      } catch (err) {
        console.error(`Failed to fetch existing photo ${i}:`, err);
        return NextResponse.json({ error: "invalid_input", message: `Could not load existing photo ${i}. Please re-upload it.` }, { status: 422 });
      }
    } else {
      return NextResponse.json({ error: "invalid_input", message: `Photo ${i} is required.` }, { status: 422 });
    }
  }

  // Run AI grading
  let gradeResult;
  try {
    gradeResult = await gradeClothing(buffers, mimeTypes, itemType, pricePaid);
  } catch (err) {
    console.error("Regrade AI call failed:", err);
    return NextResponse.json({ error: "grading_failed", message: "Grading failed. Please try again." }, { status: 500 });
  }

  // Upload only the slots that have new files; keep existing URLs for the rest
  const existingUrls = existing.imageUrls ?? [];
  const finalUrls: string[] = [...existingUrls];

  // If any slot has a new file, re-upload all three to keep paths consistent.
  // Only do the full upload if at least one slot changed.
  const hasNewFiles = newFiles.some((f) => f !== null);
  if (hasNewFiles) {
    try {
      const uploaded = await uploadGradeImages(id, buffers, mimeTypes);
      // uploaded returns all 3 URLs — use them fully
      finalUrls.splice(0, finalUrls.length, ...uploaded);
    } catch (err) {
      console.error("Image re-upload failed:", err);
      // Non-fatal — keep existing URLs
    }
  }

  // Update the grade record; reset AI-derived fields, keep user status
  const [updated] = await db
    .update(grades)
    .set({
      itemType,
      aiGrade: gradeResult.grade,
      userGrade: null, // reset override — grade changed
      confidence: gradeResult.confidence,
      wearIndicators: gradeResult.wear_indicators,
      identifiedModel: gradeResult.identified_model ?? null,
      aiPrice: gradeResult.ai_price != null ? String(gradeResult.ai_price) : null,
      pricePaid: pricePaid != null && !isNaN(pricePaid) ? String(pricePaid) : null,
      category: detectCategory(itemType, gradeResult.identified_model),
      imageUrls: finalUrls.length > 0 ? finalUrls : null,
      feedback: null, // reset — new grade, old feedback no longer relevant
    })
    .where(and(eq(grades.id, id), eq(grades.userId, user.id)))
    .returning();

  return NextResponse.json({ gradeId: updated.id });
}
