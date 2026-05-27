"use client";

import { useRef, useState } from "react";
import Image from "next/image";

interface Props {
  label: string;
  file: File | null;
  preview: string | null;
  loading: boolean;
  onChange: (file: File) => void;
  onRemove: () => void;
}

const ACCEPTED = ["image/jpeg", "image/png", "image/heic", "image/heif"];

export default function PhotoUploadSlot({
  label,
  file,
  preview,
  loading,
  onChange,
  onRemove,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const picked = files[0];
    const type = picked.type.toLowerCase();
    const name = picked.name.toLowerCase();
    const isHeic = type === "image/heic" || type === "image/heif" || name.endsWith(".heic") || name.endsWith(".heif");
    if (!ACCEPTED.includes(type) && !isHeic) return;
    onChange(picked);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }

  const isEmpty = !file && !loading;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-medium tracking-wide text-[#444]">
        {label}
      </span>

      <div
        onClick={() => isEmpty && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={[
          "relative w-full aspect-square rounded-xl border flex flex-col items-center justify-center overflow-hidden transition-all duration-200",
          isEmpty ? "cursor-pointer" : "cursor-default",
          dragOver
            ? "border-[#e53935] bg-[#e53935]/5"
            : preview
            ? "border-transparent"
            : "border-[#1a1a1a] bg-[#0d0d0d] hover:border-[#2a2a2a] hover:bg-[#111]",
        ].join(" ")}
      >
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#080808]/80 z-10">
            <Spinner />
          </div>
        )}

        {preview ? (
          <>
            <Image
              src={preview}
              alt={label}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 90vw, 280px"
            />
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onRemove(); }}
              className="absolute top-2 right-2 z-20 w-6 h-6 rounded-full bg-black/80 text-white flex items-center justify-center text-[10px] hover:bg-black transition-colors duration-150 cursor-pointer"
              aria-label="Remove photo"
            >
              ✕
            </button>
            <div className="absolute bottom-2 right-2 z-20 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
              <svg viewBox="0 0 12 12" className="w-3 h-3 fill-white">
                <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </>
        ) : !loading ? (
          <div className="flex flex-col items-center gap-2 px-4 text-center select-none">
            <UploadIcon />
            <span className="text-[10px] text-[#333]">Drag or click</span>
          </div>
        ) : null}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
    </div>
  );
}

function UploadIcon() {
  return (
    <svg
      className="w-6 h-6 text-[#2a2a2a]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="w-7 h-7 text-[#e53935] animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}
