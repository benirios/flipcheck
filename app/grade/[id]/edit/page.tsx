import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { db } from "@/lib/db";
import { grades } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import EditGradeClient from "@/components/EditGradeClient";

export default async function EditGradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const [row] = await db.select().from(grades).where(eq(grades.id, id)).limit(1);
  if (!row) notFound();
  if (row.userId !== user.id) notFound();

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 border-b border-[#1f1f1f] bg-[#080808]/95 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/">
            <img src="/logo.png" alt="HypeChecker" className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href={`/grade/${id}`}
              className="text-xs text-[#333] hover:text-[#666] transition-colors duration-200"
            >
              ← Back to results
            </Link>
            <UserButton />
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center px-6 py-12">
        <div className="w-full max-w-xl">
          <div className="mb-8">
            <h1 className="text-2xl font-black tracking-tight text-[#f5f5f5] mb-1.5">
              Edit Grade
            </h1>
            <p className="text-sm text-[#555]">
              Update photos or details — AI will re-analyze and recalculate.
            </p>
          </div>

          <EditGradeClient
            gradeId={id}
            initialItemType={row.itemType}
            initialPricePaid={row.pricePaid ? parseFloat(String(row.pricePaid)) : null}
            initialImageUrls={row.imageUrls ?? []}
          />
        </div>
      </main>
    </div>
  );
}
