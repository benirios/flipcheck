import { db } from "@/lib/db";
import { gradePacks } from "@/lib/db/schema";
import { eq, and, isNull } from "drizzle-orm";

const FREE_TIER_TOTAL = 3;
const FREE_TIER_RESET_DAYS = 30;

export async function getOrCreateFreePack(userId: string) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - FREE_TIER_RESET_DAYS * 24 * 60 * 60 * 1000);

  const [pack] = await db
    .select()
    .from(gradePacks)
    .where(
      and(
        eq(gradePacks.userId, userId),
        isNull(gradePacks.stripePaymentId)
      )
    )
    .limit(1);

  if (!pack) {
    const [newPack] = await db
      .insert(gradePacks)
      .values({
        userId,
        total: FREE_TIER_TOTAL,
        used: 0,
        periodStart: now,
      })
      .returning();
    return newPack;
  }

  // Reset if period expired
  if (pack.periodStart < cutoff) {
    const [updated] = await db
      .update(gradePacks)
      .set({ used: 0, periodStart: now })
      .where(eq(gradePacks.id, pack.id))
      .returning();
    return updated;
  }

  return pack;
}

export async function getActivePack(userId: string) {
  const packs = await db
    .select()
    .from(gradePacks)
    .where(eq(gradePacks.userId, userId));

  // Paid packs take priority; find one with remaining grades
  const paid = packs
    .filter((p) => p.stripePaymentId !== null && p.used < p.total)
    .sort((a, b) => a.purchasedAt.getTime() - b.purchasedAt.getTime());

  if (paid.length > 0) return paid[0];

  // Fall back to free pack
  return getOrCreateFreePack(userId);
}

export async function getRemainingGrades(userId: string): Promise<number> {
  const pack = await getActivePack(userId);
  return Math.max(0, pack.total - pack.used);
}

export async function decrementGrade(userId: string): Promise<boolean> {
  const pack = await getActivePack(userId);
  const remaining = pack.total - pack.used;

  if (remaining <= 0) return false;

  await db
    .update(gradePacks)
    .set({ used: pack.used + 1 })
    .where(eq(gradePacks.id, pack.id));

  return true;
}
