"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import PhotoUploadGrid, { type SlotState } from "@/components/PhotoUploadGrid";

interface Props {
  gradeId: string;
  initialItemType: string;
  initialPricePaid: number | null;
  initialImageUrls: string[];
}

export default function EditGradeClient({
  gradeId,
  initialItemType,
  initialPricePaid,
  initialImageUrls,
}: Props) {
  const router = useRouter();

  // Pre-fill slots with existing images. Each slot shows the stored photo
  // as a preview. User can click ✕ to remove and re-upload a new photo.
  const [slots, setSlots] = useState<SlotState[]>([0, 1, 2].map((i) => {
    const url = initialImageUrls[i] ?? null;
    return { file: null, preview: url, loading: false, existingUrl: url ?? undefined };
  }));

  const [itemType, setItemType] = useState(initialItemType);
  const [pricePaid, setPricePaid] = useState(
    initialPricePaid != null ? String(initialPricePaid) : ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A slot is ready if it has a new file OR an existing stored URL
  const slotReady = (s: SlotState) => s.file !== null || !!s.existingUrl;
  const allSlotsReady = slots.every(slotReady) && slots.every((s) => !s.loading);
  const canSubmit = allSlotsReady && itemType.trim().length > 0 && !submitting;

  const handleSlotsChange = useCallback((updated: SlotState[]) => {
    setSlots(updated);
    setError(null);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setSubmitting(true);

    const form = new FormData();
    form.append("itemType", itemType.trim());
    if (pricePaid.trim()) form.append("pricePaid", pricePaid.trim());

    slots.forEach((slot, i) => {
      const n = i + 1;
      if (slot.file) {
        // New file — send as multipart upload
        form.append(`photo${n}`, slot.file);
      } else if (slot.existingUrl) {
        // Unchanged — tell server to keep existing
        form.append(`photo${n}_existing`, slot.existingUrl);
      }
    });

    try {
      const res = await fetch(`/api/grade/${gradeId}/regrade`, {
        method: "PATCH",
        body: form,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? "Re-grading failed. Please try again.");
      }

      // Navigate back to results — server component will fetch fresh data
      router.push(`/grade/${gradeId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Re-grading failed. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {/* Photos */}
      <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-6">
        <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-1.5">
          Photos
        </p>
        <p className="text-[11px] text-[#333] mb-5">
          Click ✕ on a photo to swap it. Unchanged photos are reused.
        </p>
        <PhotoUploadGrid slots={slots} onSlotsChange={handleSlotsChange} />
      </div>

      {/* Item type */}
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
          onChange={(e) => { setItemType(e.target.value); setError(null); }}
          placeholder="e.g. men's denim jacket, women's Nike sneakers"
          maxLength={120}
          className="w-full bg-[#0d0d0d] border border-[#1f1f1f] rounded-lg px-4 py-3 text-sm text-[#f5f5f5] placeholder-[#252525] focus:outline-none focus:border-[#e53935]/40 focus:ring-1 focus:ring-[#e53935]/15 transition-colors duration-200"
        />
        <p className="mt-2.5 text-xs text-[#2a2a2a]">Brand + category helps with pricing.</p>
      </div>

      {/* Price paid */}
      <div className="bg-[#111] rounded-xl border border-[#1f1f1f] p-6">
        <label
          htmlFor="pricePaid"
          className="block text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-3"
        >
          Price Paid{" "}
          <span className="text-[#222] normal-case tracking-normal font-normal">(optional)</span>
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
        <p className="mt-2.5 text-xs text-[#2a2a2a]">How much you paid. Used to calculate profit margin.</p>
      </div>

      {error && <p className="text-sm text-[#e53935] px-1">{error}</p>}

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
            Re-analyzing…
          </span>
        ) : (
          "Save & Re-grade"
        )}
      </button>
    </form>
  );
}
