import Link from "next/link";

const TIERS = [
  {
    label: "Starter",
    price: "$10",
    sub: null,
    grades: "50 grades",
    detail: "$0.20 per grade · no expiry",
    highlight: false,
    badge: null,
  },
  {
    label: "Pro",
    price: "$20",
    sub: null,
    grades: "150 grades",
    detail: "$0.13 per grade · no expiry",
    highlight: false,
    badge: null,
  },
  {
    label: "Unlimited",
    price: "$29",
    sub: "/mo",
    grades: "Unlimited grades",
    detail: "Cancel anytime · billed monthly",
    highlight: true,
    badge: "Best value",
  },
];

export default function UpgradePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 border-b border-[#1f1f1f] bg-[#080808]/95 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="text-xs font-black tracking-[0.18em] uppercase text-[#e53935]">
            HypeChecker
          </Link>
          <Link href="/grade" className="text-xs text-[#333] hover:text-[#666] transition-colors duration-200">
            ← Back to grading
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-3xl">
          <div className="mb-10 text-center">
            <p className="text-[10px] font-bold text-[#e53935] tracking-[0.28em] uppercase mb-4">
              Free limit reached
            </p>
            <h1 className="text-3xl font-black tracking-tight text-[#f5f5f5] mb-3">
              Get more grades.
            </h1>
            <p className="text-sm text-[#555] leading-relaxed">
              One-time packs or a monthly subscription. No auto-renewal on packs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {TIERS.map((tier) => (
              <div
                key={tier.label}
                className={[
                  "relative rounded-xl p-7 border flex flex-col",
                  tier.highlight
                    ? "border-[#e53935]/30 bg-[#111]"
                    : "border-[#1f1f1f] bg-[#111]",
                ].join(" ")}
              >
                {tier.badge && (
                  <span className="absolute -top-2.5 left-6 bg-[#e53935] text-white text-[9px] font-black tracking-[0.2em] uppercase px-2.5 py-0.5 rounded-full">
                    {tier.badge}
                  </span>
                )}
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#333] mb-5">
                  {tier.label}
                </p>
                <div className="flex items-baseline gap-1.5 mb-1">
                  <span className="text-4xl font-black tracking-tight text-[#f5f5f5]">{tier.price}</span>
                  {tier.sub && <span className="text-sm text-[#444]">{tier.sub}</span>}
                </div>
                <p className="text-sm text-[#555] mb-1">{tier.grades}</p>
                <p className="text-xs text-[#333] mb-8">{tier.detail}</p>
                <div className="mt-auto">
                  <button
                    disabled
                    className="w-full bg-[#0d0d0d] border border-[#1a1a1a] text-[#2a2a2a] font-bold py-3 rounded-lg cursor-not-allowed text-sm"
                  >
                    Coming soon
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-[#1f1f1f] text-center">
            <p className="text-xs text-[#2a2a2a] mb-3">Free grades reset every calendar month.</p>
            <Link
              href="/dashboard"
              className="text-xs text-[#444] hover:text-[#666] transition-colors duration-150"
            >
              View your grade history →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
