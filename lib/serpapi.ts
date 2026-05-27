// Google Shopping via SerpAPI — returns active market listings aggregated
// from Poshmark, Depop, Mercari, eBay, etc.

export type PriceResult = {
  priceLow: number;
  priceHigh: number;
  listingsCount: number;
};

// Condition-specific keywords appended to query to match grade intent
const CONDITION_KEYWORDS: Record<string, string> = {
  A: "like new",
  B: "excellent used",
  C: "good used",
  D: "fair used",
};

type ShoppingItem = {
  extracted_price?: number;
  price?: string;
};

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 1) return sorted[0];
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export async function getPricing(
  itemType: string,
  grade: string
): Promise<PriceResult | null> {
  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) return null;

  const conditionKw = CONDITION_KEYWORDS[grade] ?? "used";
  const params = new URLSearchParams({
    engine: "google_shopping",
    q: `${itemType} ${conditionKw}`,
    api_key: apiKey,
    gl: "us",
    hl: "en",
    num: "40",
  });

  let data: { shopping_results?: ShoppingItem[] };
  try {
    const res = await fetch(`https://serpapi.com/search.json?${params}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    data = await res.json();
  } catch {
    return null;
  }

  const prices: number[] = (data?.shopping_results ?? [])
    .map((item) => item.extracted_price ?? null)
    .filter((p): p is number => typeof p === "number" && p > 1 && p < 2000)
    .sort((a, b) => a - b);

  if (prices.length < 3) {
    return { priceLow: 0, priceHigh: 0, listingsCount: prices.length };
  }

  return {
    priceLow: Math.round(percentile(prices, 25) * 100) / 100,
    priceHigh: Math.round(percentile(prices, 75) * 100) / 100,
    listingsCount: prices.length,
  };
}
