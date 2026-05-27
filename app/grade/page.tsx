"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import PhotoUploadGrid, { SlotState } from "@/components/PhotoUploadGrid";
import UsageIndicator from "@/components/UsageIndicator";

const EMPTY_SLOT: SlotState = { file: null, preview: null, loading: false };

export default function GradePage() {
  const router = useRouter();

  const [slots, setSlots] = useState<SlotState[]>([
    { ...EMPTY_SLOT },
    { ...EMPTY_SLOT },
    { ...EMPTY_SLOT },
  ]);
  const [itemType, setItemType] = useState("");
  const [pricePaid, setPricePaid] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const allPhotosReady = slots.every((s) => s.file !== null && !s.loading);
  const canSubmit = allPhotosReady && itemType.trim().length > 0 && !submitting;

  const handleSlotsChange = useCallback((updated: SlotState[]) => {
    setSlots(updated);
    setValidationError(null);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!allPhotosReady) {
      setValidationError("Add all 3 photos before submitting.");
      return;
    }
    if (!itemType.trim()) {
      setValidationError("Describe the item type.");
      return;
    }

    setSubmitting(true);

    const form = new FormData();
    slots.forEach((s, i) => form.append(`photo${i + 1}`, s.file!));
    form.append("itemType", itemType.trim());
    if (pricePaid.trim()) form.append("pricePaid", pricePaid.trim());

    try {
      const res = await fetch("/api/grade", { method: "POST", body: form });
      if (res.status === 402) {
        router.push("/upgrade");
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        // 429: show the server's message directly (includes reset time)
        throw new Error(body.message ?? "Grading failed. Please try again.");
      }
      const data = await res.json();
      router.push(`/grade/${data.gradeId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Grading failed. Please try again.");
      setSubmitting(false);
    }
  }

  const filledCount = slots.filter((s) => s.file !== null).length;

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 border-b border-[#1f1f1f] bg-[#080808]/95 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/">
            <img src="/logo.png" alt="HypeChecker" className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-4">
            <UsageIndicator />
            <Link
              href="/dashboard"
              className="text-xs text-[#333] hover:text-[#666] transition-colors duration-200"
            >
              History
            </Link>
            <UserButton />
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center px-6 py-12">
        <div className="w-full max-w-xl">
          <div className="mb-8">
            <h1 className="text-2xl font-black tracking-tight text-[#f5f5f5] mb-1.5">
              Grade an Item
            </h1>
            <p className="text-sm text-[#555]">
              3 photos + item type. Results in under 10 seconds.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-6">
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-5">
                Photos
                {filledCount > 0 && (
                  <span className="ml-2 text-[#e53935]">{filledCount}/3</span>
                )}
              </p>
              <PhotoUploadGrid slots={slots} onSlotsChange={handleSlotsChange} />
            </div>

            <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-6">
              <label
                htmlFor="itemType"
                className="block text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-3"
              >
                What is this?
              </label>
              <input
                id="itemType"
                type="text"
                value={itemType}
                onChange={(e) => {
                  setItemType(e.target.value);
                  setValidationError(null);
                }}
                placeholder="e.g. men's denim jacket, women's Nike sneakers"
                maxLength={120}
                className="w-full bg-[#0d0d0d] border border-[#1f1f1f] rounded-lg px-4 py-3 text-sm text-[#f5f5f5] placeholder-[#252525] focus:outline-none focus:border-[#e53935]/40 focus:ring-1 focus:ring-[#e53935]/15 transition-colors duration-200"
              />
              <p className="mt-2.5 text-xs text-[#2a2a2a]">
                Brand + category helps with pricing.
              </p>
            </div>

            <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-6">
              <label
                htmlFor="pricePaid"
                className="block text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-3"
              >
                Price Paid <span className="text-[#222] normal-case tracking-normal font-normal">(optional)</span>
              </label>
              <div className="flex items-center gap-1.5 bg-[#0d0d0d] border border-[#1f1f1f] rounded-lg px-4 py-3 focus-within:border-[#e53935]/40 focus-within:ring-1 focus-within:ring-[#e53935]/15 transition-colors duration-200">
                <span className="text-sm text-[#333] shrink-0">$</span>
                <input
                  id="pricePaid"
                  type="number"
                  min="0"
                  step="0.01"
                  value={pricePaid}
                  onChange={(e) => setPricePaid(e.target.value)}
                  placeholder="0.00"
                  className="flex-1 bg-transparent text-sm text-[#f5f5f5] placeholder-[#252525] focus:outline-none"
                />
              </div>
              <p className="mt-2.5 text-xs text-[#2a2a2a]">
                How much you paid. Used to calculate profit margin.
              </p>
            </div>

            {(validationError || error) && (
              <p className="text-sm text-[#e53935] px-1">
                {validationError ?? error}
              </p>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className={[
                "w-full py-3.5 rounded-lg font-bold text-sm transition-colors duration-150",
                canSubmit
                  ? "bg-[#e53935] hover:bg-[#c62828] active:bg-[#b71c1c] text-white cursor-pointer active:scale-[0.99]"
                  : "bg-[#111] border border-[#1f1f1f] text-[#2a2a2a] cursor-not-allowed",
              ].join(" ")}
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2.5">
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Analyzing…
                </span>
              ) : (
                "Grade This Item"
              )}
            </button>

            {!allPhotosReady && filledCount < 3 && (
              <p className="text-center text-xs text-[#2a2a2a]">
                {3 - filledCount} more photo{3 - filledCount !== 1 ? "s" : ""} needed
              </p>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
