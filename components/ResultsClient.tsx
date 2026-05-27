"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import GradeBadge, { GRADE_CONFIG, type Grade } from "./GradeBadge";
import ConfidenceBadge from "./ConfidenceBadge";

interface Props {
  gradeId: string;
  itemType: string;
  aiGrade: Grade;
  userGrade: Grade | null;
  confidence: number;
  wearIndicators: string[];
  identifiedModel: string | null;
  aiPrice: number | null;
  pricePaid: number | null;
  initialFeedback: number | null;
  imageUrls: string[];
}

export default function ResultsClient({
  gradeId,
  itemType,
  aiGrade,
  userGrade: initialUserGrade,
  confidence,
  wearIndicators,
  identifiedModel,
  aiPrice,
  pricePaid,
  initialFeedback,
  imageUrls,
}: Props) {
  const [activeGrade, setActiveGrade] = useState<Grade>(initialUserGrade ?? aiGrade);
  const [feedback, setFeedback] = useState<number | null>(initialFeedback);
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleOverride(grade: Grade) {
    if (grade === activeGrade) return;
    setOverrideError(null);
    setActiveGrade(grade);

    try {
      const res = await fetch(`/api/grade/${gradeId}/override`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setOverrideError("Failed to update grade.");
    }
  }

  async function handleFeedback(value: 1 | -1) {
    const next = feedback === value ? null : value;
    setFeedback(next);

    startTransition(async () => {
      try {
        await fetch(`/api/grade/${gradeId}/feedback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ feedback: next ?? value }),
        });
      } catch {
        // best-effort
      }
    });
  }

  const isOverridden = activeGrade !== aiGrade;
  const cfg = GRADE_CONFIG[activeGrade];

  return (
    <div className="w-full max-w-lg flex flex-col gap-3">
      {/* Grade hero */}
      <div className="bg-[#111] rounded-xl border border-[#1f1f1f] overflow-hidden">
        <div
          className="p-5 sm:p-8 flex items-center gap-4 sm:gap-6"
          style={{ background: `radial-gradient(ellipse at 20% 50%, ${cfg.glow} 0%, transparent 60%)` }}
        >
          <GradeBadge grade={activeGrade} size="lg" glow />
          <div className="flex-1">
            {aiPrice !== null ? (
              <>
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-1.5">
                  Estimated Price
                </p>
                <p className="text-3xl sm:text-4xl font-black text-[#f5f5f5] tracking-tight leading-none tabular-nums mb-1.5">
                  {aiPrice.toLocaleString("en-US", {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 0,
                  })}
                </p>
                {pricePaid != null && (() => {
                  const profit = aiPrice - pricePaid;
                  const isProfit = profit >= 0;
                  return (
                    <p className={`text-xs font-semibold mt-1 ${isProfit ? "text-emerald-500" : "text-red-400"}`}>
                      {isProfit ? "+" : ""}
                      {profit.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })} profit
                      <span className="text-[#444] font-normal"> · paid {pricePaid.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}</span>
                    </p>
                  );
                })()}
                {identifiedModel && (
                  <p className="text-xs text-[#444] mt-1">Based on {identifiedModel}</p>
                )}
              </>
            ) : (
              <>
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-1.5">
                  Estimated Price
                </p>
                <p className="text-sm text-[#444]">Research manually</p>
                {pricePaid != null && (
                  <p className="text-xs text-[#555] mt-1">Paid {pricePaid.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}</p>
                )}
              </>
            )}
            <div className="mt-3">
              <ConfidenceBadge confidence={confidence} />
            </div>
          </div>
        </div>
        {isOverridden && (
          <div className="px-8 py-3 border-t border-[#1a1a1a]">
            <p className="text-xs text-[#444]">
              AI graded {aiGrade} — you changed to {activeGrade}
            </p>
          </div>
        )}
      </div>

      {/* Photos */}
      {imageUrls.length > 0 && (
        <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-4">
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-3">Photos</p>
          <div className="grid grid-cols-3 gap-2">
            {imageUrls.map((url, i) => (
              <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                <img
                  src={url}
                  alt={`Photo ${i + 1}`}
                  className="w-full aspect-square object-cover rounded-lg border border-[#1a1a1a]"
                />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Item + wear */}
      <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-6">
        <div className="mb-4">
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-2">Item</p>
          <p className="text-sm text-[#ccc] capitalize">{itemType}</p>
          {identifiedModel && (
            <p className="text-xs text-[#555] mt-0.5">{identifiedModel}</p>
          )}
        </div>
        {wearIndicators.length > 0 && (
          <div className="pt-4 border-t border-[#1a1a1a]">
            <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-3">
              Wear & Condition
            </p>
            <ul className="flex flex-col gap-2">
              {wearIndicators.map((w, i) => (
                <li key={i} className="text-sm text-[#666] flex items-start gap-3">
                  <span className="w-1 h-1 rounded-full bg-[#2a2a2a] mt-2 flex-shrink-0" />
                  {w}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Grade override */}
      <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-6">
        <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-4">
          Override Grade
        </p>
        <div className="grid grid-cols-4 gap-2">
          {(Object.keys(GRADE_CONFIG) as Grade[]).map((g) => {
            const isActive = activeGrade === g;
            const activeBg =
              g === "A" ? "bg-emerald-500 border-emerald-600 text-white" :
              g === "B" ? "bg-blue-500 border-blue-600 text-white" :
              g === "C" ? "bg-amber-400 border-amber-500 text-white" :
                          "bg-red-500 border-red-600 text-white";
            return (
              <button
                key={g}
                onClick={() => handleOverride(g)}
                disabled={isPending}
                className={[
                  "py-3 rounded-lg font-black text-sm transition-colors duration-150 border cursor-pointer",
                  isActive
                    ? activeBg
                    : "bg-[#0d0d0d] border-[#1a1a1a] text-[#333] hover:border-[#2a2a2a] hover:text-[#666]",
                ].join(" ")}
              >
                {g}
              </button>
            );
          })}
        </div>
        {overrideError && (
          <p className="mt-3 text-xs text-[#e53935]">{overrideError}</p>
        )}
        <p className="mt-3 text-xs text-[#2a2a2a]">
          Changing grade re-fetches market pricing for that condition.
        </p>
      </div>

      {/* Edit + Feedback row */}
      <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-5 flex items-center justify-between">
        <Link
          href={`/grade/${gradeId}/edit`}
          className="text-xs font-semibold text-[#888] hover:text-[#f5f5f5] border border-[#333] hover:border-[#555] px-4 py-2 rounded-lg transition-colors duration-150"
        >
          Edit
        </Link>
        <span className="text-sm text-[#444]">Accurate grade?</span>
        <div className="flex gap-2">
          <button
            onClick={() => handleFeedback(1)}
            className={[
              "px-4 py-2 rounded-lg border text-xs font-bold transition-colors duration-150 cursor-pointer",
              feedback === 1
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                : "border-[#1f1f1f] text-[#444] hover:border-[#2a2a2a] hover:text-[#666]",
            ].join(" ")}
          >
            Yes
          </button>
          <button
            onClick={() => handleFeedback(-1)}
            className={[
              "px-4 py-2 rounded-lg border text-xs font-bold transition-colors duration-150 cursor-pointer",
              feedback === -1
                ? "bg-[#e53935]/10 border-[#e53935]/20 text-[#e53935]"
                : "border-[#1f1f1f] text-[#444] hover:border-[#2a2a2a] hover:text-[#666]",
            ].join(" ")}
          >
            No
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Link
          href="/dashboard"
          className="flex-1 bg-[#111] border border-[#1f1f1f] hover:border-[#2a2a2a] text-[#555] hover:text-[#888] font-bold py-3.5 rounded-lg text-center text-sm transition-colors duration-150"
        >
          ← History
        </Link>
        <Link
          href="/grade"
          className="flex-1 bg-[#e53935] hover:bg-[#c62828] active:bg-[#b71c1c] text-white font-bold py-3.5 rounded-lg text-center text-sm transition-colors duration-150 active:scale-[0.99] cursor-pointer"
        >
          Grade Another
        </Link>
      </div>
    </div>
  );
}
