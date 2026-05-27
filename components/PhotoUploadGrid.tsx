"use client";

import { useState, useCallback } from "react";
import PhotoUploadSlot from "./PhotoUploadSlot";

const SLOT_LABELS = ["Front View", "Back View", "Close-Up (Tag / Damage)"];
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export type SlotState = {
  file: File | null;
  preview: string | null;
  loading: boolean;
  /** Supabase URL of an already-stored image. Slot counts as filled when set. */
  existingUrl?: string;
};

interface Props {
  slots: SlotState[];
  onSlotsChange: (slots: SlotState[]) => void;
}

export default function PhotoUploadGrid({ slots, onSlotsChange }: Props) {
  const [sizeError, setSizeError] = useState<string | null>(null);

  const update = useCallback(
    (index: number, patch: Partial<SlotState>) => {
      onSlotsChange(
        slots.map((s, i) => (i === index ? { ...s, ...patch } : s))
      );
    },
    [slots, onSlotsChange]
  );

  async function handleChange(index: number, raw: File) {
    setSizeError(null);

    if (raw.size > MAX_BYTES) {
      setSizeError(`Photo ${index + 1} exceeds 10 MB limit.`);
      return;
    }

    // Only revoke blob:// URLs — don't revoke external Supabase URLs
    const prev = slots[index].preview;
    if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);

    const isHeic =
      raw.type === "image/heic" ||
      raw.type === "image/heif" ||
      raw.name.toLowerCase().endsWith(".heic") ||
      raw.name.toLowerCase().endsWith(".heif");

    if (isHeic) {
      update(index, { loading: true, file: null, preview: null });
      try {
        const heic2any = (await import("heic2any")).default;
        const converted = await heic2any({ blob: raw, toType: "image/jpeg", quality: 0.85 });
        const blob = Array.isArray(converted) ? converted[0] : converted;
        const file = new File([blob], raw.name.replace(/\.heic$/i, ".jpg").replace(/\.heif$/i, ".jpg"), {
          type: "image/jpeg",
        });
        const preview = URL.createObjectURL(file);
        update(index, { file, preview, loading: false, existingUrl: undefined });
      } catch {
        update(index, { loading: false });
        setSizeError("Failed to convert HEIC photo. Try a JPEG or PNG.");
      }
      return;
    }

    const preview = URL.createObjectURL(raw);
    update(index, { file: raw, preview, loading: false, existingUrl: undefined });
  }

  function handleRemove(index: number) {
    const prev = slots[index].preview;
    if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
    update(index, { file: null, preview: null, loading: false, existingUrl: undefined });
    setSizeError(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {slots.map((slot, i) => (
          <PhotoUploadSlot
            key={i}
            label={SLOT_LABELS[i]}
            file={slot.file}
            preview={slot.preview}
            loading={slot.loading}
            onChange={(file) => handleChange(i, file)}
            onRemove={() => handleRemove(i)}
          />
        ))}
      </div>
      {sizeError && (
        <p className="text-sm text-red-500">{sizeError}</p>
      )}
    </div>
  );
}
