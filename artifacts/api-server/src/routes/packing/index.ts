import { Router, type IRouter, type Request, type Response } from "express";
import { GeneratePackingListBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { randomUUID } from "crypto";

const router: IRouter = Router();

function getClothingQty(days: number) {
  if (days <= 3)  return { shirts: 3, pants: 2, underwear: 3, socks: 3, sleep: 1 };
  if (days <= 7)  return { shirts: 6, pants: 4, underwear: 7, socks: 5, sleep: 2 };
  if (days <= 14) return { shirts: 8, pants: 5, underwear: 10, socks: 7, sleep: 3 };
  return           { shirts: 10, pants: 6, underwear: 14, socks: 10, sleep: 4 };
}

function buildBaseCategories(details: {
  destination: string;
  days: number;
  season: string;
  tripType: string;
  accommodation: string;
  weatherSensitivity: string;
}) {
  const qty = getClothingQty(details.days);
  const isCold = details.season === "winter" || details.weatherSensitivity === "cold_sensitive";
  const isHot = details.season === "summer" || details.season === "monsoon" || details.weatherSensitivity === "heat_sensitive";
  const isBusiness = details.tripType === "business";
  const isCamping = details.accommodation === "camping" || details.tripType === "camping";

  const clothingItems = [
    { name: isBusiness ? "Dress Shirts" : "T-Shirts", quantity: qty.shirts },
    { name: isBusiness ? "Dress Trousers / Skirt" : "Pants / Shorts", quantity: qty.pants },
    { name: "Underwear", quantity: qty.underwear },
    { name: "Socks", quantity: qty.socks },
    { name: "Sleepwear", quantity: qty.sleep },
    ...(isCold ? [{ name: "Thermal Underwear", quantity: 2 }, { name: "Winter Jacket", quantity: 1 }, { name: "Warm Sweater", quantity: 2 }, { name: "Gloves & Scarf", quantity: 1 }, { name: "Warm Boots", quantity: 1 }] : []),
    ...(isHot ? [{ name: "Light Dress / Shorts", quantity: 2 }, { name: "Sandals", quantity: 1 }, { name: "Hat / Cap", quantity: 1 }] : []),
    ...(details.season === "monsoon" ? [{ name: "Rain Jacket / Poncho", quantity: 1 }, { name: "Waterproof Shoes", quantity: 1 }] : []),
    ...(isBusiness ? [{ name: "Business Shoes", quantity: 1 }, { name: "Blazer / Suit Jacket", quantity: 1 }, { name: "Ties / Accessories", quantity: 2 }] : []),
    { name: "Comfortable Walking Shoes", quantity: 1 },
  ];

  const toiletryItems = [
    { name: "Toothbrush & Toothpaste", quantity: 1 },
    { name: "Shampoo & Conditioner", quantity: 1 },
    { name: "Body Wash / Soap", quantity: 1 },
    { name: "Deodorant", quantity: 1 },
    { name: "Razor & Shaving Cream", quantity: 1 },
    { name: "Moisturizer / Lip Balm", quantity: 1 },
    ...(isHot ? [{ name: "Sunscreen SPF 50+", quantity: 1 }] : []),
    { name: "Nail Clippers", quantity: 1 },
    { name: "Hair Brush / Comb", quantity: 1 },
    ...(isCamping ? [{ name: "Bug Repellent", quantity: 1 }] : []),
  ];

  const electronicsItems = [
    { name: "Phone & Charger", quantity: 1 },
    { name: "Power Bank", quantity: 1 },
    { name: "Travel Adapter", quantity: 1 },
    { name: "Earphones / Headphones", quantity: 1 },
    ...(isBusiness ? [{ name: "Laptop & Charger", quantity: 1 }] : []),
    { name: "Camera", quantity: 1 },
  ];

  const documentItems = [
    { name: "Passport / ID", quantity: 1 },
    { name: "Flight Tickets (printed / digital)", quantity: 1 },
    { name: "Hotel / Accommodation Reservations", quantity: 1 },
    { name: "Travel Insurance Documents", quantity: 1 },
    { name: "Credit / Debit Cards", quantity: 2 },
    { name: "Emergency Cash", quantity: 1 },
    ...(isBusiness ? [{ name: "Business Cards", quantity: 1 }, { name: "Meeting Documents", quantity: 1 }] : []),
  ];

  const essentialItems = [
    { name: "Backpack / Day Bag", quantity: 1 },
    { name: "Reusable Water Bottle", quantity: 1 },
    { name: "Travel Pillow", quantity: 1 },
    { name: "First Aid Kit", quantity: 1 },
    { name: "Prescription Medications", quantity: 1 },
    { name: "Snacks for Journey", quantity: 1 },
    ...(details.days >= 7 ? [{ name: "Laundry Bag", quantity: 1 }] : []),
    ...(isCamping ? [{ name: "Flashlight / Headlamp", quantity: 1 }, { name: "Sleeping Bag", quantity: 1 }] : []),
  ];

  return [
    { id: "clothing", name: "Clothing", icon: "shirt", items: clothingItems },
    { id: "toiletries", name: "Toiletries", icon: "droplets", items: toiletryItems },
    { id: "electronics", name: "Electronics", icon: "plug", items: electronicsItems },
    { id: "documents", name: "Documents", icon: "file-text", items: documentItems },
    { id: "travel_essentials", name: "Travel Essentials", icon: "briefcase", items: essentialItems },
  ];
}

async function getAiActivityItemsAndTips(details: {
  destination: string;
  days: number;
  season: string;
  tripType: string;
  activities: string[];
  accommodation: string;
  weatherSensitivity: string;
}): Promise<{
  activityItems: Array<{ name: string; quantity: number }>;
  travelTips: Array<{ type: string; title: string; description: string }>;
}> {
  const prompt = `For a ${details.days}-day ${details.season} trip to ${details.destination} (${details.tripType.replace(/_/g, " ")}, staying at ${details.accommodation}), planned activities: ${details.activities.join(", ")}.

Return ONLY this JSON (no explanation):
{
  "activityItems": [
    {"name": "item name", "quantity": 1}
  ],
  "travelTips": [
    {"type": "weather", "title": "Weather Advice", "description": "2-3 sentence tip"},
    {"type": "local", "title": "Local Tips", "description": "2-3 sentence tip"},
    {"type": "safety", "title": "Safety Tips", "description": "2-3 sentence tip"},
    {"type": "cultural", "title": "Cultural Tips", "description": "2-3 sentence tip"}
  ]
}

activityItems: 8-12 specific gear items needed for these activities at this destination/season. Be specific and practical.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5-nano",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });

  const rawContent = completion.choices[0]?.message?.content ?? "";
  const jsonMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)```/) ?? rawContent.match(/(\{[\s\S]*\})/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : rawContent.trim();

  const parsed = JSON.parse(jsonStr);
  return {
    activityItems: parsed.activityItems ?? [],
    travelTips: parsed.travelTips ?? [],
  };
}

router.post("/generate", async (req: Request, res: Response) => {
  const parsed = GeneratePackingListBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: parsed.error.message });
    return;
  }

  const details = parsed.data;

  try {
    // Build standard categories instantly with rule-based logic
    const baseCategories = buildBaseCategories(details);

    // Call AI only for activity-specific items + travel tips (much smaller/faster)
    const { activityItems, travelTips } = await getAiActivityItemsAndTips(details);

    const allCategories = [
      ...baseCategories.map((cat) => ({
        ...cat,
        items: cat.items.map((item) => ({
          id: randomUUID(),
          name: item.name,
          quantity: item.quantity,
          category: cat.id,
          checked: false,
        })),
      })),
      {
        id: "activity_specific",
        name: "Activity Essentials",
        icon: "star",
        items: activityItems.map((item) => ({
          id: randomUUID(),
          name: item.name,
          quantity: item.quantity ?? 1,
          category: "activity_specific",
          checked: false,
        })),
      },
    ];

    const totalItems = allCategories.reduce((sum, cat) => sum + cat.items.length, 0);

    res.json({
      destination: details.destination,
      categories: allCategories,
      travelTips,
      totalItems,
    });
  } catch (err) {
    console.error("Packing list generation error:", err);
    res.status(500).json({
      error: "GENERATION_FAILED",
      message: "Failed to generate packing list. Please try again.",
    });
  }
});

export default router;
