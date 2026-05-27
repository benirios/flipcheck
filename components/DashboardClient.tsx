"use client";

import { useState } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import {
  Inbox, Check, Trash2, Search,
  Sparkles, Paperclip, MoreHorizontal, User, RotateCcw, X, ArrowLeft,
} from "lucide-react";

type Status = "active" | "starred" | "sold" | "archived" | "trashed";
type GradeChar = "A" | "B" | "C" | "D";
type ViewType = "all" | "starred" | "sold" | "archive" | "trash" | string;

export interface GradeItem {
  id: string;
  itemType: string;
  aiGrade: GradeChar;
  userGrade: GradeChar | null;
  confidence: number;
  wearIndicators: string[];
  identifiedModel: string | null;
  aiPrice: number | null;
  pricePaid: number | null;
  status: Status;
  category: string | null;
  createdAt: string;
  imageUrls: string[];
}

const GRADE_COLOR: Record<string, string> = {
  A: "#22c55e", B: "#3b82f6", C: "#f59e0b", D: "#ef4444",
};

const CAT_COLOR: Record<string, string> = {
  Clothing: "#e53935",
  Shoes: "#ff8a80",
  Accessories: "#f59e0b",
  Outerwear: "#10b981",
};

function fmtTime(iso: string) {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (days === 1) return "Yesterday";
  if (days < 7) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function fmtPrice(n: number) {
  return "$" + Math.round(n).toLocaleString();
}

export default function DashboardClient({ initialGrades }: { initialGrades: GradeItem[] }) {
  const [grades, setGrades] = useState<GradeItem[]>(initialGrades);
  const [view, setView] = useState<ViewType>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const visible = grades.filter((g) => {
    if (view === "all" && (g.status === "archived" || g.status === "trashed")) return false;
    if (view === "starred" && g.status !== "starred") return false;
    if (view === "sold" && g.status !== "sold") return false;
    if (view === "archive" && g.status !== "archived") return false;
    if (view === "trash" && g.status !== "trashed") return false;
    if (!["all","starred","sold","archive","trash"].includes(view)) {
      if (g.category !== view) return false;
      if (g.status === "archived" || g.status === "trashed") return false;
    }
    if (search) {
      const q = search.toLowerCase();
      return g.itemType.toLowerCase().includes(q) || (g.identifiedModel?.toLowerCase().includes(q) ?? false);
    }
    return true;
  });

  const active = grades.find((g) => g.id === activeId) ?? null;

  async function setStatus(id: string, status: Status) {
    setGrades((prev) => prev.map((g) => g.id === id ? { ...g, status } : g));
    await fetch(`/api/grade/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  }

  async function permanentlyDelete(id: string) {
    const idx = visible.findIndex((g) => g.id === id);
    const next = visible[idx + 1] ?? visible[idx - 1] ?? null;
    setGrades((prev) => prev.filter((g) => g.id !== id));
    setActiveId(next?.id ?? null);
    await fetch(`/api/grade/${id}/delete`, { method: "DELETE" });
  }

  function changeView(v: ViewType) {
    setView(v);
    setActiveId(null);
  }

  const counts = {
    all: grades.filter((g) => g.status !== "archived" && g.status !== "trashed").length,
    starred: grades.filter((g) => g.status === "starred").length,
    sold: grades.filter((g) => g.status === "sold").length,
    trash: grades.filter((g) => g.status === "trashed").length,
  };

  const CATEGORIES = ["Clothing", "Shoes", "Accessories", "Outerwear"];

  const NAV = [
    { id: "all" as ViewType, Icon: Inbox, label: "All Grades", count: counts.all },
    { id: "sold" as ViewType, Icon: Check, label: "Sold", count: counts.sold || undefined },
    { id: "trash" as ViewType, Icon: Trash2, label: "Trash", count: counts.trash || undefined },
  ];

  const grade = active ? ((active.userGrade ?? active.aiGrade) as GradeChar) : null;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">

      {/* ── Top bar ──────────────────────────────────────────────── */}
      <div className="h-12 shrink-0 border-b border-[#1a1a1a] bg-[#080808] flex items-center justify-between px-4 z-20">
        <Link href="/">
          <img src="/logo.png" alt="HypeChecker" className="h-9 w-auto" />
        </Link>

        {/* Search — hidden on mobile */}
        <div className="hidden md:flex items-center gap-2 bg-[#111] border border-[#1a1a1a] rounded-lg px-3 py-1.5 w-48 lg:w-64">
          <Search className="w-3 h-3 text-white/25 shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search grades"
            className="flex-1 bg-transparent text-xs text-white/60 placeholder-white/20 outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          {/* Grade shortcut on mobile */}
          <Link
            href="/grade"
            className="md:hidden flex items-center gap-1.5 bg-white text-black text-[11px] font-semibold px-3 py-1.5 rounded-lg"
          >
            <Sparkles className="w-3 h-3" />
            Grade
          </Link>
          <UserButton />
        </div>
      </div>

      {/* ── 3-panel body ─────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar — desktop only */}
        <aside className="hidden lg:flex w-52 shrink-0 border-r border-[#1a1a1a] bg-[#080808] flex-col p-3 gap-0.5 overflow-y-auto">
          <Link
            href="/grade"
            className="flex items-center justify-center gap-2 w-full bg-white text-black text-xs font-semibold px-3 py-2 rounded-lg mb-3 hover:bg-white/90 transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            Grade New Item
          </Link>

          {NAV.map(({ id, Icon, label, count }) => (
            <button
              key={id}
              onClick={() => changeView(id)}
              className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs w-full text-left transition-colors ${
                view === id ? "bg-white/10 text-white" : "text-white/50 hover:bg-white/[0.04] hover:text-white/70"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="flex-1">{label}</span>
              {count !== undefined && <span className="text-[10px] text-white/25">{count}</span>}
            </button>
          ))}

          <p className="text-[9px] font-bold uppercase tracking-widest text-white/20 mt-5 mb-1.5 px-2.5">
            Categories
          </p>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => changeView(cat)}
              className={`flex items-center gap-2.5 px-2.5 py-1 rounded-md text-xs w-full text-left transition-colors ${
                view === cat ? "bg-white/10 text-white/80" : "text-white/40 hover:bg-white/[0.04] hover:text-white/60"
              }`}
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: CAT_COLOR[cat] ?? "#666" }} />
              {cat}
            </button>
          ))}
        </aside>

        {/* ── List panel ───────────────────────────────────────────
            Mobile:  full-width, hidden when reader is open
            Tablet+: w-72, always visible beside reader          */}
        <div
          className={`flex-col border-r border-[#1a1a1a] overflow-hidden bg-[#0a0a0a] shrink-0
            ${activeId ? "hidden md:flex md:w-72" : "flex w-full md:w-72"}`}
        >
          {/* Filter tabs — visible on non-desktop */}
          <div
            className="lg:hidden flex items-center gap-1 px-3 py-2 border-b border-[#1a1a1a] shrink-0 overflow-x-auto"
            style={{ scrollbarWidth: "none" }}
          >
            {NAV.map(({ id, Icon, label }) => (
              <button
                key={id}
                onClick={() => changeView(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  view === id ? "bg-white/15 text-white" : "text-white/40 hover:text-white/60"
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                {label}
              </button>
            ))}
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => changeView(cat)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  view === cat ? "bg-white/15 text-white" : "text-white/40 hover:text-white/60"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: CAT_COLOR[cat] ?? "#666" }} />
                {cat}
              </button>
            ))}
          </div>

          {/* Mobile search */}
          <div
            className="md:hidden flex items-center gap-2 mx-3 my-2 bg-[#111] border border-[#1a1a1a] rounded-lg px-3 py-2 shrink-0"
          >
            <Search className="w-3 h-3 text-white/25 shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search grades"
              className="flex-1 bg-transparent text-xs text-white/60 placeholder-white/20 outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            {visible.length === 0 ? (
              <div className="flex items-center justify-center h-24 text-xs text-white/20">
                No items
              </div>
            ) : (
              visible.map((item) => {
                const g = (item.userGrade ?? item.aiGrade) as GradeChar;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveId(item.id)}
                    className={`w-full text-left px-4 py-3 border-b border-white/[0.04] transition-colors ${
                      item.id === activeId ? "bg-white/[0.07]" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-white truncate max-w-[150px]">
                        {item.identifiedModel ?? item.itemType}
                      </span>
                      <span className="text-[10px] text-white/25 shrink-0 ml-1">{fmtTime(item.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span
                        className="text-[9px] font-black px-1 rounded leading-tight"
                        style={{ color: GRADE_COLOR[g], background: `${GRADE_COLOR[g]}22` }}
                      >
                        {g}
                      </span>
                      {item.aiPrice && (
                        <span className="text-[10px] font-semibold" style={{ color: GRADE_COLOR[g] }}>
                          {fmtPrice(item.aiPrice)}
                        </span>
                      )}
                      {item.pricePaid != null && item.aiPrice != null && (() => {
                        const profit = item.aiPrice - item.pricePaid;
                        return (
                          <span className={`text-[9px] font-semibold ${profit >= 0 ? "text-emerald-500" : "text-red-400"}`}>
                            {profit >= 0 ? "+" : ""}{fmtPrice(profit)}
                          </span>
                        );
                      })()}
                      {item.status === "sold" && (
                        <span className="text-[9px] px-1 rounded bg-white/10 text-white/35 font-medium">SOLD</span>
                      )}
                    </div>
                    <p className="text-[10px] text-white/25 truncate">
                      {item.wearIndicators?.[0] ?? item.itemType}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ── Reader panel ─────────────────────────────────────────
            Mobile:  full-width, hidden when no item selected
            Tablet+: flex-1, always visible                      */}
        <div
          className={`flex-1 flex-col overflow-hidden bg-[#0c0c0c]
            ${activeId ? "flex" : "hidden md:flex"}`}
        >
          {active && grade ? (
            <>
              {/* Toolbar */}
              <div className="h-10 border-b border-[#1a1a1a] flex items-center justify-between px-4 shrink-0">
                <div className="flex items-center gap-1">
                  {/* Back — mobile/tablet only */}
                  <button
                    onClick={() => setActiveId(null)}
                    className="lg:hidden flex items-center gap-1 text-white/40 hover:text-white/70 transition-colors pr-2 mr-1 border-r border-white/[0.08]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>

                  {active.status === "trashed" ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setStatus(active.id, "active")}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-white/50 hover:bg-white/5 hover:text-white/80 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                      <button
                        onClick={() => permanentlyDelete(active.id)}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-[#ef4444]/70 hover:bg-[#ef4444]/10 hover:text-[#ef4444] transition-colors"
                      >
                        <X className="w-3 h-3" />
                        Delete permanently
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-0.5">
                      <ToolBtn
                        Icon={Check}
                        title="Mark sold"
                        active={active.status === "sold"}
                        onClick={() => setStatus(active.id, active.status === "sold" ? "active" : "sold")}
                      />
                      <ToolBtn
                        Icon={Trash2}
                        title="Trash"
                        onClick={() => setStatus(active.id, "trashed")}
                      />
                    </div>
                  )}
                </div>
                <button className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-white/5 transition-colors">
                  <MoreHorizontal className="w-3.5 h-3.5 text-white/35" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5 md:py-6">
                <h2 className="text-base font-semibold text-white mb-5">
                  Grade {grade} — {active.identifiedModel ?? active.itemType}
                </h2>

                {/* Item row */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-white/[0.06] border border-white/10">
                    <User className="w-4 h-4 text-white/40" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {active.identifiedModel ?? active.itemType}
                    </p>
                    <p className="text-[10px] text-white/35">Graded {fmtTime(active.createdAt)}</p>
                  </div>
                  {active.category && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-white/10 text-white/50 shrink-0">
                      {active.category}
                    </span>
                  )}
                </div>

                {/* Photos */}
                {active.imageUrls?.length > 0 && (
                  <div className="flex gap-2 mb-4">
                    {active.imageUrls.map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="flex-1">
                        <img
                          src={url}
                          alt={`Photo ${i + 1}`}
                          className="w-full aspect-square object-cover rounded-lg border border-white/[0.06]"
                        />
                      </a>
                    ))}
                  </div>
                )}

                {/* AI analysis */}
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-4 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-3 h-3 text-[#ff8a80]" />
                    <span className="text-[10px] font-semibold text-white/50">Analysis by HypeChecker</span>
                  </div>
                  <p className="text-xs text-white/55 leading-relaxed">
                    Condition grade {grade} assigned with{" "}
                    {active.confidence >= 85 ? "high" : active.confidence >= 65 ? "medium" : "low"} confidence.
                    {active.aiPrice != null && (
                      <> Estimated resale <span className="text-white font-semibold">{fmtPrice(active.aiPrice)}</span>
                      {active.pricePaid != null && (() => {
                        const profit = active.aiPrice! - active.pricePaid!;
                        return (
                          <span className={profit >= 0 ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>
                            {" "}({profit >= 0 ? "+" : ""}{fmtPrice(profit)} profit)
                          </span>
                        );
                      })()}
                      .</>
                    )}
                    {active.pricePaid != null && active.aiPrice == null && (
                      <> Paid <span className="text-white font-semibold">{fmtPrice(active.pricePaid)}</span>.</>
                    )}
                  </p>
                </div>

                {/* Wear notes */}
                {active.wearIndicators?.length > 0 && (
                  <div className="space-y-2 mb-5">
                    {active.wearIndicators.map((note) => (
                      <p key={note} className="text-xs text-white/45 flex items-start gap-2">
                        <span className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: GRADE_COLOR[grade] }} />
                        {note}
                      </p>
                    ))}
                  </div>
                )}

                {/* Grade display */}
                <div className="grid grid-cols-4 gap-2 mb-5">
                  {(["A", "B", "C", "D"] as const).map((g) => (
                    <div
                      key={g}
                      className="py-2.5 rounded-xl text-xs font-black text-center border select-none"
                      style={
                        g === grade
                          ? { background: GRADE_COLOR[g], borderColor: GRADE_COLOR[g], color: "#fff" }
                          : { background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.18)" }
                      }
                    >
                      {g}
                    </div>
                  ))}
                </div>

                {/* Attachment */}
                <div className="flex items-center gap-2 text-[10px] text-white/25 bg-white/[0.03] rounded-lg px-3 py-2 border border-white/[0.05]">
                  <Paperclip className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    grade-report-{(active.identifiedModel ?? active.itemType).toLowerCase().replace(/\s+/g, "-")}.pdf
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="hidden md:flex flex-1 items-center justify-center">
              <p className="text-xs text-white/15">Select an item</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

function ToolBtn({
  Icon, title, onClick, active = false,
}: {
  Icon: React.FC<{ className?: string }>;
  title: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-white/5 ${active ? "text-yellow-400" : "text-white/35"}`}
    >
      <Icon className="w-3.5 h-3.5" />
    </button>
  );
}
