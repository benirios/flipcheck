import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getPricing, type PriceResult } from "@/lib/serpapi";
import { makeCacheKey, cacheGet, cacheSet } from "@/lib/cache";
import { db } from "@/lib/db";
import { grades } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

const BodySchema = z.object({
  grade: z.enum(["A", "B", "C", "D"]),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "invalid_input" }, { status: 422 });
  }

  // Fetch grade row (must belong to this user)
  const [row] = await db
    .select()
    .from(grades)
    .where(and(eq(grades.id, id), eq(grades.userId, user.id)))
    .limit(1);

  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // Re-fetch eBay pricing for the new grade (cached)
  const cacheKey = makeCacheKey(row.itemType, body.grade);
  let pricing: PriceResult | null = await cacheGet<PriceResult>(cacheKey);
  if (!pricing) {
    pricing = await getPricing(row.itemType, body.grade);
    if (pricing) await cacheSet(cacheKey, pricing);
  }

  // Persist override + updated price
  await db
    .update(grades)
    .set({
      userGrade: body.grade,
      priceLow: pricing ? String(pricing.priceLow) : null,
      priceHigh: pricing ? String(pricing.priceHigh) : null,
      ebayListingsCount: pricing?.listingsCount ?? null,
    })
    .where(eq(grades.id, id));

  return NextResponse.json({
    priceLow: pricing?.priceLow ?? null,
    priceHigh: pricing?.priceHigh ?? null,
    listingsCount: pricing?.listingsCount ?? null,
    insufficientData: pricing !== null && pricing.listingsCount < 10,
  });
}
