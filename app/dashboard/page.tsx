import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { grades } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import DashboardClient, { type GradeItem } from "@/components/DashboardClient";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const rows = await db
    .select()
    .from(grades)
    .where(eq(grades.userId, user.id))
    .orderBy(desc(grades.createdAt));

  const items: GradeItem[] = rows.map((row) => ({
    id: row.id,
    itemType: row.itemType,
    aiGrade: row.aiGrade as GradeItem["aiGrade"],
    userGrade: (row.userGrade ?? null) as GradeItem["userGrade"],
    confidence: row.confidence,
    wearIndicators: row.wearIndicators ?? [],
    identifiedModel: row.identifiedModel ?? null,
    aiPrice: row.aiPrice ? parseFloat(String(row.aiPrice)) : null,
    pricePaid: row.pricePaid ? parseFloat(String(row.pricePaid)) : null,
    status: (row.status ?? "active") as GradeItem["status"],
    category: row.category ?? null,
    createdAt: row.createdAt.toISOString(),
    imageUrls: row.imageUrls ?? [],
  }));

  return <DashboardClient initialGrades={items} />;
}
