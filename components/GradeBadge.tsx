const GRADE_CONFIG = {
  A: {
    label: "Like New",
    bg: "bg-emerald-500",
    text: "text-white",
    border: "border-emerald-600",
    glow: "rgba(34,197,94,0.18)",
  },
  B: {
    label: "Excellent",
    bg: "bg-blue-500",
    text: "text-white",
    border: "border-blue-600",
    glow: "rgba(59,130,246,0.18)",
  },
  C: {
    label: "Good",
    bg: "bg-amber-400",
    text: "text-white",
    border: "border-amber-500",
    glow: "rgba(245,158,11,0.18)",
  },
  D: {
    label: "Fair",
    bg: "bg-red-500",
    text: "text-white",
    border: "border-red-600",
    glow: "rgba(239,68,68,0.18)",
  },
} as const;

type Grade = keyof typeof GRADE_CONFIG;

interface Props {
  grade: Grade;
  size?: "sm" | "lg";
  glow?: boolean;
}

export default function GradeBadge({ grade, size = "lg", glow = false }: Props) {
  const cfg = GRADE_CONFIG[grade] ?? GRADE_CONFIG.D;
  const isLg = size === "lg";

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className={[
          "flex items-center justify-center font-black border",
          cfg.bg,
          cfg.text,
          cfg.border,
          isLg
            ? "w-20 h-20 text-4xl rounded-xl"
            : "w-9 h-9 text-lg rounded-md",
        ].join(" ")}
        style={glow ? { boxShadow: `0 0 48px ${cfg.glow}, 0 0 96px ${cfg.glow}` } : undefined}
      >
        {grade}
      </div>
      {isLg && (
        <span className="text-xs text-[#444] font-medium">{cfg.label}</span>
      )}
    </div>
  );
}

export { GRADE_CONFIG };
export type { Grade };
