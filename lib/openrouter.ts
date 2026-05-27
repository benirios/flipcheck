import OpenAI from "openai";
import { z } from "zod";

const MODEL = process.env.OPENROUTER_MODEL ?? "google/gemini-2.5-flash";

const GradeSchema = z.object({
  grade: z.enum(["A", "B", "C", "D"]),
  confidence: z.number().int().min(0).max(100),
  wear_indicators: z.preprocess(
    (v) => (typeof v === "string" ? [v] : v),
    z.array(z.string())
  ),
  identified_model: z.string().nullable(),
  ai_price: z.number().nullable(),
});

export type GradeResult = z.infer<typeof GradeSchema>;

const PROMPT = (itemType: string, pricePaid?: number | null) => `You are an expert clothing condition grader for resellers on secondhand platforms like Vinted, Depop, Poshmark, and Vestiaire Collective.
${pricePaid != null ? `\nThe user paid $${pricePaid.toFixed(2)} for this item. Factor this into your pricing context — if the estimated resale price is close to or below what they paid, note that in your wear indicators.\n` : ""}
Analyze these 3 photos of a "${itemType}":
- Photo 1: Front view
- Photo 2: Back view
- Photo 3: Close-up (tag or damage area)

Assign a condition grade using these exact standards:
- A (Like New): No visible wear whatsoever. Pristine. Could pass as brand new with tags.
- B (Excellent): Minor wear only. No defects, stains, or damage. Very good condition.
- C (Good): Noticeable wear but fully functional. May have cosmetic issues (light pilling, minor fading). No structural damage.
- D (Fair): Significant wear or visible damage (stains, tears, holes, broken hardware). Still wearable but clearly flawed.

Be strict. If in doubt between two grades, choose the lower one — resellers get buyer disputes from overgrading.

Respond ONLY with valid JSON. No markdown, no explanation outside the JSON:
{
  "grade": "A" | "B" | "C" | "D",
  "confidence": <integer 0-100>,
  "wear_indicators": ["concise description of each issue found, or 'No visible wear' if pristine"],
  "identified_model": "Brand + model name if identifiable from tags/logos/silhouette (e.g. 'Nike Air Force 1', 'Levi\\'s 501'), or null if unknown",
  "ai_price": <single realistic resale price in USD as a number. This item will be listed on Depop, Vinted, or Poshmark — platforms with young, price-sensitive buyers. Step 1 — establish A-grade baseline price (like-new condition, sold on these platforms): Fast fashion (Zara, H&M, ASOS, Shein) = $5-15. Common sportswear (Nike basics, Adidas, Converse, Vans, Levi's) = 20-35% of retail. Premium streetwear (Stone Island, Carhartt WIP, North Face, Polo Ralph Lauren) = 35-50% of retail. Mass-market hype sneakers (Air Force 1, Dunk Low non-collab, Jordan 1 Mid) = 30-45% of retail. True limited collabs/hype (Jordan 1 OG/bred/chicago, Yeezy 350, SB Dunk collabs) = 50-70% of retail. Designer/niche fashion (Maison Mihara Yasuhiro, Rick Owens, Margiela, Comme des Garçons, Acne Studios, A-COLD-WALL, Dries Van Noten) = 25-40% of retail — buyer pool is small on these platforms and prices are low even for rare pieces. Luxury heritage (Gucci, Prada, LV, Balenciaga) = 40-60% of retail on Vinted/Depop (still well below Vestiaire). Step 2 — apply grade multiplier to that baseline: A=100%, B=70%, C=40%, D=20%. Step 3 — round to nearest $5. null only if identified_model is null>
}`;

function getClient() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY environment variable is not set.");
  return new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
    defaultHeaders: {
      "HTTP-Referer": process.env.APP_URL ?? "http://localhost:3000",
      "X-Title": "HypeChecker",
    },
  });
}

async function callOpenRouter(buffers: Buffer[], mimeTypes: string[], itemType: string, pricePaid?: number | null): Promise<GradeResult> {
  const client = getClient();

  const imageContent: OpenAI.Chat.ChatCompletionContentPart[] = buffers.map((buf, i) => ({
    type: "image_url",
    image_url: {
      url: `data:${mimeTypes[i] || "image/jpeg"};base64,${buf.toString("base64")}`,
    },
  }));

  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    temperature: 0,
    messages: [
      {
        role: "user",
        content: [
          ...imageContent,
          { type: "text", text: PROMPT(itemType, pricePaid) },
        ],
      },
    ],
  });

  const text = response.choices[0]?.message?.content ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`No JSON in response: ${text}`);

  return GradeSchema.parse(JSON.parse(jsonMatch[0]));
}

export async function gradeClothing(
  buffers: Buffer[],
  mimeTypes: string[],
  itemType: string,
  pricePaid?: number | null
): Promise<GradeResult> {
  try {
    return await callOpenRouter(buffers, mimeTypes, itemType, pricePaid);
  } catch (err) {
    console.warn("OpenRouter call failed, retrying:", err);
    return callOpenRouter(buffers, mimeTypes, itemType, pricePaid);
  }
}
