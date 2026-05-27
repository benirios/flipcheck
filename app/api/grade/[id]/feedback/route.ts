import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { grades } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

const BodySchema = z.object({
  feedback: z.union([z.literal(1), z.literal(-1)]),
});

export async function POST(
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

  const result = await db
    .update(grades)
    .set({ feedback: body.feedback })
    .where(and(eq(grades.id, id), eq(grades.userId, user.id)));

  // `result` is void for neon-http; treat silently — if row didn't exist, no harm done
  void result;

  return NextResponse.json({ ok: true });
}
