import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { grades } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

const VALID = new Set(["active", "starred", "sold", "archived", "trashed"]);

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  if (!VALID.has(body.status)) {
    return NextResponse.json({ error: "invalid_status" }, { status: 422 });
  }

  await db
    .update(grades)
    .set({ status: body.status })
    .where(and(eq(grades.id, id), eq(grades.userId, user.id)));

  return NextResponse.json({ ok: true });
}
