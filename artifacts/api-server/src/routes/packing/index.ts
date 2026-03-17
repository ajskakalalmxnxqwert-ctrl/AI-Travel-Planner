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

const ACTIVITY_ITEMS: Record<string, Array<{ name: string; quantity: number }>> = {
  swimming: [
    { name: "Swimsuit", quantity: 2 },
    { name: "Rash guard", quantity: 1 },
    { name: "Beach towel", quantity: 1 },
    { name: "Reef-safe sunscreen SPF 30+", quantity: 1 },
    { name: "Waterproof sandals", quantity: 1 },
    { name: "Dry bag / waterproof phone case", quantity: 1 },
  ],
  hiking: [
    { name: "Hiking boots", quantity: 1 },
    { name: "Trekking poles", quantity: 1 },
    { name: "Moisture-wicking socks", quantity: 3 },
    { name: "Daypack (20-30L)", quantity: 1 },
    { name: "Trail map / GPS app", quantity: 1 },
    { name: "Energy bars / trail mix", quantity: 5 },
    { name: "Blister prevention bandages", quantity: 1 },
  ],
  skiing: [
    { name: "Ski jacket & pants", quantity: 1 },
    { name: "Thermal base layer", quantity: 2 },
    { name: "Ski gloves", quantity: 1 },
    { name: "Ski goggles", quantity: 1 },
    { name: "Helmet", quantity: 1 },
    { name: "Neck gaiter / balaclava", quantity: 1 },
    { name: "Hand warmers", quantity: 4 },
  ],
  sightseeing: [
    { name: "Comfortable walking shoes", quantity: 1 },
    { name: "Lightweight daypack", quantity: 1 },
    { name: "Reusable water bottle", quantity: 1 },
    { name: "Portable phone charger", quantity: 1 },
    { name: "Guidebook / city map", quantity: 1 },
    { name: "Sunglasses", quantity: 1 },
  ],
  shopping: [
    { name: "Foldable tote bag", quantity: 2 },
    { name: "Extra luggage space / collapsible bag", quantity: 1 },
    { name: "Comfortable shoes for long walks", quantity: 1 },
    { name: "Small crossbody bag / money belt", quantity: 1 },
  ],
  camping: [
    { name: "Tent", quantity: 1 },
    { name: "Sleeping bag", quantity: 1 },
    { name: "Sleeping pad / mat", quantity: 1 },
    { name: "Headlamp + extra batteries", quantity: 1 },
    { name: "Camp stove & fuel", quantity: 1 },
    { name: "Cookware set", quantity: 1 },
    { name: "Multi-tool / knife", quantity: 1 },
    { name: "Firestarter / matches", quantity: 1 },
    { name: "Bear canister / food storage", quantity: 1 },
  ],
  cycling: [
    { name: "Bike helmet", quantity: 1 },
    { name: "Cycling shorts (padded)", quantity: 2 },
    { name: "Cycling gloves", quantity: 1 },
    { name: "Bike lock", quantity: 1 },
    { name: "Repair kit (tube, pump, levers)", quantity: 1 },
    { name: "Reflective gear / lights", quantity: 1 },
  ],
  surfing: [
    { name: "Surfboard (or rental reservation)", quantity: 1 },
    { name: "Wetsuit", quantity: 1 },
    { name: "Surf wax", quantity: 1 },
    { name: "Rash guard", quantity: 1 },
    { name: "Board shorts / bikini", quantity: 2 },
    { name: "Reef-safe sunscreen", quantity: 1 },
    { name: "Leash", quantity: 1 },
  ],
  meetings: [
    { name: "Laptop & charger", quantity: 1 },
    { name: "Notebook & pens", quantity: 1 },
    { name: "Business cards", quantity: 20 },
    { name: "Presentation clicker", quantity: 1 },
    { name: "Portable monitor / HDMI adapter", quantity: 1 },
    { name: "Professional attire (extra outfit)", quantity: 2 },
  ],
  nightlife: [
    { name: "Smart casual outfit", quantity: 2 },
    { name: "Dress shoes / heels", quantity: 1 },
    { name: "Small clutch / wristlet", quantity: 1 },
    { name: "Portable breath mints", quantity: 1 },
    { name: "Cash for cover charges / tips", quantity: 1 },
  ],
};

function buildActivityItems(activities: string[]) {
  const seen = new Set<string>();
  const result: Array<{ name: string; quantity: number }> = [];
  for (const act of activities) {
    const key = act.toLowerCase().replace(/\s+/g, "_");
    const items = ACTIVITY_ITEMS[key] ?? ACTIVITY_ITEMS[act.toLowerCase()] ?? [];
    for (const item of items) {
      if (!seen.has(item.name.toLowerCase())) {
        seen.add(item.name.toLowerCase());
        result.push(item);
      }
    }
  }
  return result;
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

async function getAiTravelTips(details: {
  destination: string;
  days: number;
  season: string;
  tripType: string;
  activities: string[];
}): Promise<Array<{ type: string; title: string; description: string }>> {
  const prompt = `Give 4 short travel tips for a ${details.days}-day ${details.season} ${details.tripType} trip to ${details.destination} (activities: ${details.activities.join(", ")}).
Return ONLY this JSON, each description max 2 sentences:
[
  {"type":"weather","title":"Weather Advice","description":"..."},
  {"type":"local","title":"Local Tips","description":"..."},
  {"type":"safety","title":"Safety Tips","description":"..."},
  {"type":"cultural","title":"Cultural Tips","description":"..."}
]`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5-nano",
    max_completion_tokens: 400,
    messages: [{ role: "user", content: prompt }],
  });

  const rawContent = completion.choices[0]?.message?.content ?? "";
  const jsonMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)```/) ?? rawContent.match(/(\[[\s\S]*\])/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : rawContent.trim();
  return JSON.parse(jsonStr);
}

router.post("/generate", async (req: Request, res: Response) => {
  const parsed = GeneratePackingListBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: parsed.error.message });
    return;
  }

  const details = parsed.data;

  try {
    const baseCategories = buildBaseCategories(details);
    const activityItems = buildActivityItems(details.activities);

    const tipsPromise = getAiTravelTips(details).catch(() => [
      { type: "weather", title: "Weather Advice", description: `Check the local forecast for ${details.destination} before you leave and pack accordingly.` },
      { type: "local", title: "Local Tips", description: "Learn a few words in the local language and keep small cash for tips and local transport." },
      { type: "safety", title: "Safety Tips", description: "Keep copies of your important documents and share your itinerary with someone at home." },
      { type: "cultural", title: "Cultural Tips", description: "Research local customs and dress codes, especially when visiting religious or traditional sites." },
    ]);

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
      ...(activityItems.length > 0 ? [{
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
      }] : []),
    ];

    const travelTips = await tipsPromise;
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
