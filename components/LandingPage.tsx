"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  ChevronRight, Menu, Search, Reply, Forward, Archive, Trash2,
  MoreHorizontal, Sparkles, Paperclip, Star, Send, FileText,
  Inbox, Clock, Tag, Check,
} from "lucide-react";
import Link from "next/link";
import { SignInButton, SignUpButton } from "@clerk/nextjs";

// ── Types ───────────────────────────────────────────────────────────────────
interface LandingProps {
  isSignedIn: boolean;
}

// ── Brand ───────────────────────────────────────────────────────────────────
const BRAND = "#e53935";

// ── Shiny gradient (red palette) ────────────────────────────────────────────
const gradientStyle: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, #7a0000 0%, #c62828 25%, #ff8a80 50%, #c62828 75%, #7a0000 100%)",
  backgroundSize: "200% auto",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  WebkitTextFillColor: "transparent",
};

// ── Grade colors ─────────────────────────────────────────────────────────────
const GRADE_COLOR: Record<string, string> = {
  A: "#22c55e", B: "#3b82f6", C: "#f59e0b", D: "#ef4444",
};

// ── Primitives ───────────────────────────────────────────────────────────────

function AppleLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 384 512" fill="currentColor" className={className}>
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}

function StartButton({
  label = "Start for free",
  full = false,
  href,
  onClick,
}: {
  label?: string;
  full?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const cls = `group inline-flex items-center justify-center gap-2 rounded-full bg-white text-black font-medium text-sm px-5 py-3 transition-all hover:bg-white/90 active:scale-[0.98] ${full ? "w-full" : ""}`;
  const content = (
    <>
      {label}
      <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-[1px]" />
    </>
  );
  if (href) return <Link href={href} className={cls}>{content}</Link>;
  return <button onClick={onClick} className={cls}>{content}</button>;
}

function SectionEyebrow({ label, tag }: { label: string; tag?: string }) {
  return (
    <div className="flex items-center gap-3 text-xs text-white/60 font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-white" />
      {label}
      {tag && (
        <span className="px-2 py-0.5 rounded-full border border-white/10 text-white/50">
          {tag}
        </span>
      )}
    </div>
  );
}

// ── Noise filter SVG ─────────────────────────────────────────────────────────
function NoiseFilter() {
  return (
    <svg width="0" height="0" className="absolute">
      <defs>
        <filter id="hero-noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 0" />
          <feComposite in2="SourceGraphic" operator="in" result="noise" />
          <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
        </filter>
      </defs>
    </svg>
  );
}

// ── Pricing noise filter ──────────────────────────────────────────────────────
function PricingNoiseFilter() {
  return (
    <svg width="0" height="0" className="absolute">
      <defs>
        <filter id="c3-noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" stitchTiles="stitch" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.075" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" result="noise" />
          <feBlend in="SourceGraphic" in2="noise" mode="overlay" />
        </filter>
      </defs>
    </svg>
  );
}

// ── Navbar ───────────────────────────────────────────────────────────────────
const NAV_LINKS = ["How it works", "Pricing", "FAQ", "Blog"];

function Navbar({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="sticky top-0 z-50 border-b border-white/10 bg-black/40 backdrop-blur-md"
    >
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link href="/">
          <img src="/logo.png" alt="HypeChecker" className="h-9 w-auto" />
        </Link>

        {/* Center links */}
        <div className="hidden md:flex gap-8">
          {NAV_LINKS.map((link, i) => (
            <motion.a
              key={link}
              href={link === "Pricing" ? "#pricing" : link === "FAQ" ? "#faq" : "#"}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05, duration: 0.4 }}
              className="text-white/70 text-sm font-medium hover:text-white transition-colors"
            >
              {link}
            </motion.a>
          ))}
        </div>

        {/* Right */}
        <div className="hidden md:flex items-center gap-3">
          {isSignedIn ? (
            <StartButton label="Go to Dashboard" href="/dashboard" />
          ) : (
            <>
              <SignInButton mode="modal">
                <button className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer">
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <StartButton label="Start for free" />
              </SignUpButton>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button className="md:hidden w-10 h-10 rounded-full border border-white/10 bg-white/5 flex items-center justify-center">
          <Menu className="w-4 h-4 text-white/70" />
        </button>
      </div>
    </motion.nav>
  );
}

// ── Hero ─────────────────────────────────────────────────────────────────────
function Hero({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <section className="pt-16 md:pt-28 pb-20 text-center flex flex-col items-center relative z-10">
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="text-4xl md:text-7xl font-semibold tracking-tight leading-none"
      >
        <span className="text-white/60">Condition graded.</span>
        <br />
        <span className="text-white">
          Price{" "}
          <span className="animate-shiny" style={gradientStyle}>
            confirmed.
          </span>
        </span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
        className="mt-8 text-white/60 max-w-md text-base leading-[1.5]"
      >
        HypeChecker is the premier grading platform for resellers. It leverages
        powerful AI to analyze condition, identify wear, and surface real market
        prices from eBay sold listings — in under 10 seconds.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.5 }}
        className="mt-8 flex flex-col items-center gap-3"
      >
        {isSignedIn ? (
          <StartButton label="Grade an Item" href="/grade" />
        ) : (
          <SignUpButton mode="modal">
            <StartButton label="Start for free" />
          </SignUpButton>
        )}
        <span className="text-xs text-white/40">
          3 free grades every month · No credit card required
        </span>
      </motion.div>

      {/* Grade badges */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 0.5 }}
        className="flex items-center gap-3 mt-16"
      >
        {(["A", "B", "C", "D"] as const).map((g) => (
          <div key={g} className="flex flex-col items-center gap-1.5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black"
              style={{
                color: GRADE_COLOR[g],
                backgroundColor: `${GRADE_COLOR[g]}18`,
                border: `1px solid ${GRADE_COLOR[g]}25`,
              }}
            >
              {g}
            </div>
            <span className="text-[10px] text-white/30 font-medium">
              {["Like New", "Excellent", "Good", "Fair"][["A","B","C","D"].indexOf(g)]}
            </span>
          </div>
        ))}
      </motion.div>
    </section>
  );
}

// ── macOS menu bar ────────────────────────────────────────────────────────────
const MENU_ITEMS = ["File", "Grade", "View", "History", "Window", "Help"];

function MenuBar() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.9, duration: 0.5 }}
      className="relative z-10 h-10 bg-black/40 backdrop-blur-md border-t border-b border-white/10"
    >
      <div className="max-w-6xl mx-auto px-6 h-full flex items-center justify-between text-xs">
        <div className="flex items-center gap-4">
          <AppleLogo className="w-3.5 h-3.5 text-white/80" />
          <span className="font-bold text-white">HypeChecker</span>
          {MENU_ITEMS.map((item, i) => (
            <span
              key={item}
              className={`text-white/60 hover:text-white cursor-default select-none ${
                i > 2 ? "hidden sm:inline" : ""
              } ${i > 3 ? "hidden md:inline" : ""}`}
            >
              {item}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2 text-white/50">
          <Search className="w-3.5 h-3.5" />
          <span>Wed May 27 2:14 PM</span>
        </div>
      </div>
    </motion.div>
  );
}

// ── Grade mockup ──────────────────────────────────────────────────────────────
const GRADE_ITEMS = [
  { name: "Nike Air Jordan 1 Mid", subject: "Grade A — University Blue", preview: "Front view clean, sole pristine, no creasing or yellowing detected...", time: "9:41 AM", unread: true, active: true, grade: "A", price: "$145" },
  { name: "Levi's 501 Straight", subject: "Grade B — Stonewash", preview: "Minor fading on knees, tag intact, all stitching secure...", time: "8:12 AM", unread: true, grade: "B", price: "$38" },
  { name: "Supreme Box Logo Tee", subject: "Grade C — White FW21", preview: "Some pilling around collar, slight discoloration on left sleeve...", time: "Yesterday", unread: false, grade: "C", price: "$110" },
  { name: "Adidas Yeezy 350 V2", subject: "Grade A — Zebra DS", preview: "Deadstock condition, original box, all tags still attached...", time: "Yesterday", unread: false, grade: "A", price: "$320" },
  { name: "Patagonia Better Sweater", subject: "Grade B — Navy Blue", preview: "Light use, pilling on cuffs, all zippers fully functional...", time: "Mon", unread: false, grade: "B", price: "$65" },
  { name: "Carhartt WIP Detroit", subject: "Grade A — Hamilton Brown", preview: "Excellent condition, minor elbows wear, all hardware intact...", time: "Mon", unread: false, grade: "A", price: "$180" },
];

function GradeMockup() {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = GRADE_ITEMS[activeIdx];

  return (
    <div className="max-w-6xl mx-auto px-6 py-16 md:py-24 relative z-10">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0e1014]/90 backdrop-blur-2xl"
      >
        {/* Title bar */}
        <div className="h-10 border-b border-white/[0.06] flex items-center justify-between px-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
            <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
            <span className="w-3 h-3 rounded-full bg-[#28c840]" />
          </div>
          <span className="text-xs text-white/50 font-medium">HypeChecker — Grades</span>
          <div className="w-14" />
        </div>

        {/* Body */}
        <div className="grid grid-cols-12 h-[520px]">
          {/* Sidebar */}
          <div className="col-span-3 border-r border-white/[0.06] bg-black/30 p-4 flex flex-col gap-4">
            <button className="w-full flex items-center gap-2 rounded-lg bg-white text-black text-xs font-semibold px-3 py-2 justify-center">
              <Sparkles className="w-3 h-3" />
              Grade New Item
            </button>

            <nav className="flex flex-col gap-0.5">
              {[
                { icon: Inbox, label: "All Grades", count: 12, active: true },
                { icon: Star, label: "Starred", count: 3 },
                { icon: Send, label: "Sold" },
                { icon: FileText, label: "Drafts", count: 2 },
                { icon: Archive, label: "Archive" },
                { icon: Trash2, label: "Trash" },
              ].map(({ icon: Icon, label, count, active }) => (
                <div
                  key={label}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-xs cursor-default ${
                    active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="flex-1">{label}</span>
                  {count && <span className="text-[10px] text-white/40">{count}</span>}
                </div>
              ))}
            </nav>

            <div className="mt-2">
              <p className="text-[9px] font-semibold uppercase tracking-widest text-white/30 mb-2 px-2">
                Categories
              </p>
              {[
                { label: "Clothing", color: BRAND },
                { label: "Shoes", color: "#ff8a80" },
                { label: "Accessories", color: "#f59e0b" },
                { label: "Outerwear", color: "#10b981" },
              ].map(({ label, color }) => (
                <div key={label} className="flex items-center gap-2 px-2 py-1 text-xs text-white/50">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Item list */}
          <div className="col-span-4 border-r border-white/[0.06] flex flex-col">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-white/[0.06]">
              <Search className="w-3 h-3 text-white/30" />
              <span className="text-xs text-white/30">Search grades</span>
            </div>
            <div className="flex-1 overflow-auto">
              {GRADE_ITEMS.map((item, i) => (
                <button
                  key={i}
                  onClick={() => setActiveIdx(i)}
                  className={`w-full text-left px-4 py-3 border-b border-white/[0.04] transition-colors ${
                    i === activeIdx ? "bg-white/[0.07]" : "hover:bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-semibold ${item.unread ? "text-white" : "text-white/70"}`}>
                      {item.name}
                    </span>
                    <span className="text-[10px] text-white/40">{item.time}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span
                      className="text-[9px] font-black px-1 rounded"
                      style={{ color: GRADE_COLOR[item.grade], background: `${GRADE_COLOR[item.grade]}18` }}
                    >
                      {item.grade}
                    </span>
                    <span className="text-[10px] font-semibold" style={{ color: GRADE_COLOR[item.grade] }}>
                      {item.price}
                    </span>
                  </div>
                  <p className="text-[10px] text-white/40 truncate">{item.preview}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Reader */}
          <div className="col-span-5 flex flex-col">
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06]">
              <div className="flex items-center gap-1">
                {[Reply, Forward, Archive, Trash2].map((Icon, i) => (
                  <button key={i} className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-white/5">
                    <Icon className="w-3.5 h-3.5 text-white/50" />
                  </button>
                ))}
              </div>
              <button className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-white/5">
                <MoreHorizontal className="w-3.5 h-3.5 text-white/50" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto px-5 py-4">
              <h3 className="text-sm font-semibold text-white mb-3">{active.subject}</h3>

              {/* Sender row */}
              <div className="flex items-center gap-2 mb-4">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black text-white"
                  style={{
                    background: `linear-gradient(135deg, ${GRADE_COLOR[active.grade]}, #0B2551)`,
                  }}
                >
                  {active.name[0]}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{active.name}</p>
                  <p className="text-[10px] text-white/40">Graded {active.time}</p>
                </div>
                <span
                  className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-full"
                  style={{ color: GRADE_COLOR[active.grade], background: `${GRADE_COLOR[active.grade]}18` }}
                >
                  {active.grade === "A" ? "Clothing" : active.grade === "B" ? "Shoes" : "Accessories"}
                </span>
              </div>

              {/* AI Summary card */}
              <div className="rounded-lg bg-white/[0.04] border border-white/[0.08] p-3 mb-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <Sparkles className="w-3 h-3" style={{ color: "#ff8a80" }} />
                  <span className="text-[10px] font-semibold text-white/70">Analysis by HypeChecker</span>
                </div>
                <p className="text-[11px] text-white/60 leading-relaxed">
                  Condition grade {active.grade} assigned with high confidence. Estimated market price{" "}
                  <span className="text-white font-semibold">{active.price}</span> based on 14 recent
                  eBay sold listings for comparable items.
                </p>
              </div>

              {/* Wear notes */}
              <div className="space-y-1.5 mb-4">
                {[
                  "Front view: minimal wear, no visible damage",
                  "Tag intact with original size label",
                  "No stains, odor indicators, or structural issues",
                ].map((note) => (
                  <p key={note} className="text-[11px] text-white/50 flex items-start gap-2">
                    <span className="w-1 h-1 rounded-full mt-1.5 flex-shrink-0" style={{ background: GRADE_COLOR[active.grade] }} />
                    {note}
                  </p>
                ))}
              </div>

              {/* Grade override */}
              <div className="grid grid-cols-4 gap-1.5 mb-4">
                {(["A", "B", "C", "D"] as const).map((g) => (
                  <div
                    key={g}
                    className="py-2 rounded-lg text-xs font-black text-center border select-none cursor-pointer"
                    style={
                      g === active.grade
                        ? { background: GRADE_COLOR[g], borderColor: GRADE_COLOR[g], color: "#fff" }
                        : { background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.25)" }
                    }
                  >
                    {g}
                  </div>
                ))}
              </div>

              {/* Attachment */}
              <div className="flex items-center gap-2 text-[10px] text-white/40 bg-white/[0.03] rounded-lg px-3 py-2">
                <Paperclip className="w-3 h-3" />
                grade-report-{active.name.toLowerCase().replace(/ /g, "-")}.pdf
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ── Feature / Triage ──────────────────────────────────────────────────────────
function FeatureTriage() {
  const TRIAGE_ITEMS = [
    { label: "Ready to List", count: 4, color: "#ffffff", items: ["Nike Air Jordan 1 — $145", "Yeezy 350 V2 — $320"] },
    { label: "Needs Review", count: 7, color: "#e5e5e5", items: ["Supreme Box Tee — Grade C", "Patagonia Sweater — B"] },
    { label: "Recently Graded", count: 18, color: "#a3a3a3", items: ["Carhartt WIP Jacket — A", "Levi's 501 — B"] },
    { label: "Archived", count: 13, color: "#525252", items: ["Old items · Sold lots · Bulk batch"] },
  ];

  return (
    <section className="max-w-6xl mx-auto px-6 py-20 md:py-28 relative z-10">
      <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-start">
        {/* Left */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <SectionEyebrow label="AI Grading" tag="AI-native" />
          <h2 className="mt-5 text-3xl md:text-5xl font-semibold tracking-tight leading-[1.02]">
            Grade your closet<br />in a single pass.
          </h2>
          <p className="mt-6 text-white/60 text-base leading-[1.6] max-w-md">
            HypeChecker reads every photo, understands condition, and routes noise away
            from signal. Focus on listings that move — the AI handles everything else.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {["Auto-detect brand", "Instant eBay price", "Condition notes", "Override anytime"].map((chip) => (
              <span
                key={chip}
                className="text-xs text-white/70 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03]"
              >
                {chip}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Right card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="liquid-glass rounded-2xl p-5"
        >
          <p className="text-xs text-white/40 mb-4">Today · 42 items graded</p>
          <div className="flex flex-col gap-3">
            {TRIAGE_ITEMS.map(({ label, count, color, items }) => (
              <div key={label} className="liquid-glass rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold" style={{ color }}>{label}</span>
                  <span className="text-[10px] text-white/40">{count}</span>
                </div>
                {items.map((item) => (
                  <p key={item} className="text-[11px] text-white/40 truncate">{item}</p>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ── Logo cloud ────────────────────────────────────────────────────────────────
const PLATFORMS = ["eBay", "Depop", "Grailed", "Poshmark", "Vinted", "StockX", "GOAT", "Vestiaire"];

function LogoCloud() {
  return (
    <section className="max-w-6xl mx-auto px-6 py-16 md:py-20 relative z-10">
      <p className="text-xs uppercase tracking-widest text-white/40 text-center">
        Trusted by resellers on the world's top platforms
      </p>
      <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-6">
        {PLATFORMS.map((name, i) => (
          <motion.div
            key={name}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
            className="text-sm font-semibold tracking-tight text-white/50 hover:text-white transition-colors text-center cursor-default"
          >
            {name}
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ── Testimonials ──────────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    quote: "HypeChecker saved me hours every week. I used to spend 20 minutes researching each item — now it's under 10 seconds.",
    name: "Alex Torres",
    role: "Full-time Reseller",
    company: "DEPOP",
  },
  {
    quote: "The AI grading is scary accurate. My sell-through rate jumped 40% in the first month because I finally priced things right.",
    name: "Jamie Park",
    role: "Sneaker Reseller",
    company: "STOCKX",
  },
  {
    quote: "Finally stopped leaving money on the table. Real eBay sold data means I know exactly what buyers will pay.",
    name: "Sam Wilson",
    role: "Vintage Clothing Seller",
    company: "GRAILED",
  },
];

function Testimonials() {
  return (
    <section className="max-w-6xl mx-auto px-6 py-20 md:py-28 border-t border-white/10 relative z-10">
      <div className="grid md:grid-cols-3 gap-6">
        {TESTIMONIALS.map(({ quote, name, role, company }, i) => (
          <motion.figure
            key={name}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1, duration: 0.6 }}
            className="liquid-glass rounded-2xl p-6"
          >
            <blockquote className="text-sm text-white/80 leading-[1.6]">
              &ldquo;{quote}&rdquo;
            </blockquote>
            <figcaption className="mt-6 pt-5 border-t border-white/10">
              <p className="text-sm font-semibold text-white">{name}</p>
              <p className="text-xs text-white/50">{role}</p>
              <p className="text-xs text-white font-semibold tracking-wide mt-0.5">{company}</p>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}

// ── Pricing ───────────────────────────────────────────────────────────────────
const PLANS = [
  {
    tier: "Free",
    monthly: "$0",
    yearly: "$0",
    desc: "For resellers just getting started. 3 grades every calendar month, no credit card required.",
    features: [
      "3 grades per month",
      "A–D condition grading",
      "Real eBay market price",
      "Itemized wear notes",
      "Grade override",
    ],
  },
  {
    tier: "Casual",
    monthly: "$9.99",
    yearly: "$9.99",
    desc: "For occasional resellers who need more than 3 grades. Pack never expires.",
    features: [
      "50 grades (one-time pack)",
      "Everything in Free",
      "$0.20 per grade",
      "Priority AI processing",
      "Export grade reports",
    ],
  },
  {
    tier: "Unlimited",
    monthly: "$24.99/mo",
    yearly: "$249/yr",
    desc: "For power resellers grading 100+ items a month. Obvious choice at that volume.",
    features: [
      "Unlimited grades",
      "Everything in Casual",
      "Batch upload (coming soon)",
      "Team access (coming soon)",
      "API access (coming soon)",
    ],
    pro: true,
  },
];

function Pricing() {
  const [yearly, setYearly] = useState(false);

  return (
    <section id="pricing" className="c3-pricing-section relative z-10">
      <PricingNoiseFilter />

      <div className="c3-watermark-container">
        <div className="c3-watermark-main">
          <span className="c3-watermark-line-1">Know the price.</span>
          <span className="c3-watermark-line-2">Every time.</span>
        </div>
      </div>

      <div className="c3-grid">
        {PLANS.map(({ tier, monthly, yearly: yearlyPrice, desc, features, pro }) => (
          <div key={tier} className={`c3-card ${pro ? "c3-card-pro" : ""}`}>
            <p className="c3-tier-small">{tier}</p>
            <p className="c3-tier-large">{yearly ? yearlyPrice : monthly}</p>
            <p className="c3-desc">{desc}</p>
            <ul className="c3-list">
              {features.map((f) => (
                <li key={f}>
                  <span className="c3-check">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            <button className="c3-btn">Choose Plan</button>
          </div>
        ))}
      </div>

      <div className="c3-toggle-wrap">
        <span className="text-sm text-white/60">Yearly</span>
        <button
          className={`c3-toggle ${yearly ? "active" : ""}`}
          onClick={() => setYearly(!yearly)}
          aria-label="Toggle yearly billing"
        >
          <span className="c3-toggle-knob" />
        </button>
      </div>
    </section>
  );
}

// ── Final CTA ──────────────────────────────────────────────────────────────────
function FinalCTA({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <section className="max-w-6xl mx-auto px-6 py-20 md:py-32 relative z-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="liquid-glass relative overflow-hidden rounded-3xl px-8 py-16 md:py-24 text-center"
      >
        {/* Glow overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{ background: "radial-gradient(600px circle at 50% 0%, rgba(229,57,53,0.2), transparent 70%)" }}
        />

        <h2 className="relative text-4xl md:text-6xl font-semibold tracking-tight leading-[1.02]">
          Stop guessing.
          <br />
          <span className="text-white/40">Start pricing</span> with data.
        </h2>
        <p className="relative mt-6 text-white/60 max-w-md mx-auto text-sm leading-[1.6]">
          Join thousands of resellers who treat grading like a tool — not a guessing game.
          3 free grades every month. No credit card required.
        </p>
        <div className="relative mt-10 flex flex-wrap items-center justify-center gap-4">
          {isSignedIn ? (
            <StartButton label="Grade an Item" href="/grade" />
          ) : (
            <SignUpButton mode="modal">
              <StartButton label="Create free account" />
            </SignUpButton>
          )}
          <a
            href="#pricing"
            className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 text-white text-sm font-medium px-5 py-3 hover:bg-white/5 transition-colors"
          >
            See pricing
            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-[1px]" />
          </a>
        </div>
      </motion.div>
    </section>
  );
}

// ── Footer ─────────────────────────────────────────────────────────────────────
function Footer({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <footer className="border-t border-white/[0.06] py-8 relative z-10">
      <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <img src="/logo.png" alt="HypeChecker" className="h-9 w-auto opacity-20" />
        <div className="flex items-center gap-6">
          <a href="#pricing" className="text-xs text-white/20 hover:text-white/50 transition-colors">Pricing</a>
          {isSignedIn ? (
            <Link href="/dashboard" className="text-xs text-white/20 hover:text-white/50 transition-colors">Dashboard</Link>
          ) : (
            <SignInButton mode="modal">
              <button className="text-xs text-white/20 hover:text-white/50 transition-colors cursor-pointer">Sign in</button>
            </SignInButton>
          )}
        </div>
        <span className="text-xs text-white/10">© {new Date().getFullYear()} HypeChecker</span>
      </div>
    </footer>
  );
}

// ── Root ────────────────────────────────────────────────────────────────────────
export default function LandingPage({ isSignedIn }: LandingProps) {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0c0c0c] text-white">
      <NoiseFilter />


      {/* Background blob */}
      <style>{`
        @keyframes blob-morph {
          0%,100% { border-radius:60% 40% 30% 70%/60% 30% 70% 40%; }
          20%     { border-radius:30% 60% 70% 40%/50% 60% 30% 60%; }
          40%     { border-radius:50% 30% 60% 40%/30% 60% 40% 70%; }
          60%     { border-radius:40% 70% 30% 60%/60% 40% 70% 30%; }
          80%     { border-radius:70% 30% 50% 60%/40% 70% 30% 50%; }
        }
        @keyframes blob-move {
          0%,100% { top:  5vh; left: 10vw; }
          25%     { top: 20vh; left: 50vw; }
          50%     { top: 45vh; left: 30vw; }
          75%     { top: 15vh; left: 60vw; }
        }
        @keyframes blob-morph-2 {
          0%,100% { border-radius:40% 60% 60% 40%/40% 40% 60% 60%; }
          33%     { border-radius:60% 40% 30% 70%/60% 60% 40% 40%; }
          66%     { border-radius:30% 70% 50% 50%/50% 30% 70% 50%; }
        }
        @keyframes blob-move-2 {
          0%,100% { top: 50vh; left: 55vw; }
          40%     { top: 70vh; left: 10vw; }
          70%     { top: 30vh; left: 70vw; }
        }
      `}</style>
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div style={{
          position:"absolute",
          width:"55vw", height:"55vw",
          background:"radial-gradient(circle at 40% 40%, #e53935 0%, #7a0000 50%, transparent 75%)",
          filter:"blur(110px)",
          opacity:0.10,
          animation:"blob-morph 14s ease-in-out infinite, blob-move 20s ease-in-out infinite",
        }}/>
        <div style={{
          position:"absolute",
          width:"35vw", height:"35vw",
          background:"radial-gradient(circle at 60% 50%, #ff5252 0%, #c62828 55%, transparent 80%)",
          filter:"blur(90px)",
          opacity:0.07,
          animation:"blob-morph-2 10s ease-in-out infinite, blob-move-2 26s ease-in-out infinite",
        }}/>
      </div>

      {/* Vertical guide lines */}
      <div className="hidden md:block pointer-events-none fixed inset-y-0 left-1/2 -translate-x-[calc(50%+36rem)] w-px bg-white/10 z-[5]" />
      <div className="hidden md:block pointer-events-none fixed inset-y-0 left-1/2 translate-x-[calc(-50%+36rem)] w-px bg-white/10 z-[5]" />

      <Navbar isSignedIn={isSignedIn} />
      <Hero isSignedIn={isSignedIn} />
      <GradeMockup />
      <FeatureTriage />
      <LogoCloud />
      <Testimonials />
      <Pricing />
      <FinalCTA isSignedIn={isSignedIn} />
      <Footer isSignedIn={isSignedIn} />
    </div>
  );
}
