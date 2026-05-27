"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function UsageIndicator() {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/usage")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.remaining === "number") setRemaining(d.remaining);
      })
      .catch(() => {});
  }, []);

  if (remaining === null) return null;

  if (remaining === 0) {
    return (
      <Link
        href="/upgrade"
        className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#e53935] border border-[#e53935]/20 px-2.5 py-1 rounded-lg hover:bg-[#e53935]/8 transition-all duration-200"
      >
        0 left — Upgrade
      </Link>
    );
  }

  return (
    <span
      className={[
        "text-[10px] font-bold tracking-[0.15em] uppercase px-2.5 py-1 rounded-lg border",
        remaining <= 1
          ? "text-amber-400/80 border-amber-400/15"
          : "text-[#333] border-[#1f1f1f]",
      ].join(" ")}
    >
      {remaining} left
    </span>
  );
}
