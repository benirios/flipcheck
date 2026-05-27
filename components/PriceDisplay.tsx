interface Props {
  priceLow: number | null;
  priceHigh: number | null;
  listingsCount: number | null;
  insufficientData?: boolean;
  label?: string;
}

function fmt(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export default function PriceDisplay({ priceLow, priceHigh, listingsCount, insufficientData, label = "Suggested Price" }: Props) {
  const noData = priceLow === null || priceHigh === null;

  if (noData || insufficientData) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-[11px] font-medium tracking-wider uppercase text-[#444]">{label}</span>
        <div className="flex items-center gap-2 text-[#444]">
          <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" clipRule="evenodd" />
          </svg>
          <span className="text-sm">
            {insufficientData && listingsCount !== null
              ? `Insufficient data (${listingsCount} listing${listingsCount !== 1 ? "s" : ""}) — research manually`
              : "Insufficient data — research manually"}
          </span>
        </div>
      </div>
    );
  }

  const same = priceLow === priceHigh;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-medium tracking-wider uppercase text-[#444]">{label}</span>
      <div
        className="text-5xl font-extrabold text-[#f5f5f5] tracking-tight leading-none"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {same ? fmt(priceLow) : `${fmt(priceLow)} – ${fmt(priceHigh)}`}
      </div>
      {listingsCount !== null && (
        <span className="text-xs text-[#333]">
          {listingsCount} Google Shopping listing{listingsCount !== 1 ? "s" : ""}
        </span>
      )}
    </div>
  );
}
