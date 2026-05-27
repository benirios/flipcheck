import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export type SessionUser = { id: string; email: string };

export async function getSessionUser(): Promise<SessionUser | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const [existing] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.clerkId, userId))
    .limit(1);

  if (existing) return existing;

  // First login — fetch email from Clerk and create DB record
  const clerkUser = await currentUser();
  const email =
    clerkUser?.emailAddresses[0]?.emailAddress ?? `${userId}@clerk.local`;

  const [created] = await db
    .insert(users)
    .values({ email, clerkId: userId })
    .onConflictDoUpdate({
      target: users.email,
      set: { clerkId: userId },
    })
    .returning({ id: users.id, email: users.email });

  return created ?? null;
}
