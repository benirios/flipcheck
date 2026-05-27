import { notFound } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { db } from "@/lib/db";
import { grades } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import ResultsClient from "@/components/ResultsClient";
import type { Grade } from "@/components/GradeBadge";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let row;
  try {
    const rows = await db
      .select()
      .from(grades)
      .where(eq(grades.id, id))
      .limit(1);
    row = rows[0];
  } catch {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="text-center max-w-sm">
            <p className="text-sm text-[#444] mb-1.5">Database not configured.</p>
            <p className="text-xs text-[#333]">Set DATABASE_URL in .env.local and run npm run db:push.</p>
          </div>
        </main>
      </div>
    );
  }

  if (!row) notFound();

  const aiPrice = row.aiPrice ? parseFloat(String(row.aiPrice)) : null;
  const pricePaid = row.pricePaid ? parseFloat(String(row.pricePaid)) : null;

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 flex flex-col items-center px-6 py-10">
        <ResultsClient
          gradeId={row.id}
          itemType={row.itemType}
          aiGrade={row.aiGrade as Grade}
          userGrade={(row.userGrade as Grade) ?? null}
          confidence={row.confidence}
          wearIndicators={row.wearIndicators ?? []}
          identifiedModel={row.identifiedModel ?? null}
          aiPrice={aiPrice}
          pricePaid={pricePaid}
          initialFeedback={row.feedback ?? null}
          imageUrls={row.imageUrls ?? []}
        />
      </main>
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#1f1f1f] bg-[#080808]/95 backdrop-blur-md">
      <div className="max-w-lg mx-auto px-6 h-14 flex items-center justify-between">
        <Link href="/">
          <img src="/logo.png" alt="HypeChecker" className="h-9 w-auto" />
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-xs text-[#333] hover:text-[#666] transition-colors duration-200">
            History
          </Link>
          <UserButton />
        </div>
      </div>
    </header>
  );
}
