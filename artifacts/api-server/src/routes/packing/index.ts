import { Router, type IRouter, type Request, type Response } from "express";
import { GeneratePackingListBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { randomUUID } from "crypto";

const router: IRouter = Router();

function buildSystemPrompt(): string {
  return `You are a professional travel packing assistant. Generate a comprehensive, personalized packing list in JSON format based on the traveler's trip details.

Return ONLY valid JSON with this exact structure:
{
  "categories": [
    {
      "id": "clothing",
      "name": "Clothing",
      "icon": "shirt",
      "items": [
        { "name": "T-Shirts", "quantity": 5, "category": "clothing" },
        ...
      ]
    },
    ...
  ],
  "travelTips": [
    { "type": "weather", "title": "Weather Advice", "description": "..." },
    { "type": "local", "title": "Local Tips", "description": "..." },
    { "type": "safety", "title": "Safety Tips", "description": "..." },
    { "type": "cultural", "title": "Cultural Tips", "description": "..." }
  ]
}

Categories to include (all of them, with relevant items):
1. "clothing" (icon: "shirt") - Clothing items with smart quantities based on trip length
2. "toiletries" (icon: "droplets") - Toiletries and personal care
3. "electronics" (icon: "plug") - Electronics and accessories
4. "documents" (icon: "file-text") - Documents and important papers
5. "travel_essentials" (icon: "briefcase") - Travel essentials and accessories
6. "activity_specific" (icon: "star") - Activity-specific items based on planned activities

For clothing quantities, use these rules:
- Up to 3 days: 3 shirts, 3 underwear, 2 socks pairs, 2 pants/bottoms
- 4-7 days: 5-6 shirts, 7 underwear, 5 socks pairs, 3-4 pants/bottoms
- 8-14 days: 7-8 shirts, 10 underwear, 7 socks pairs, 4-5 pants/bottoms
- 15+ days: 10 shirts, 14 underwear, 10 socks pairs, 6 pants/bottoms
(Suggest packing light for long trips with laundry options)

Be specific about quantities and relevant to the destination, season, activities, and trip type.
Include practical items travelers often forget.
Make travel tips specific to the destination and useful.`;
}

function buildUserPrompt(details: {
  destination: string;
  days: number;
  season: string;
  tripType: string;
  activities: string[];
  gender?: string;
  accommodation: string;
  weatherSensitivity: string;
}): string {
  return `Generate a packing list for:
- Destination: ${details.destination}
- Trip duration: ${details.days} days
- Season: ${details.season}
- Trip type: ${details.tripType.replace(/_/g, " ")}
- Activities: ${details.activities.join(", ")}
- Gender: ${details.gender || "not specified"}
- Accommodation: ${details.accommodation}
- Weather sensitivity: ${details.weatherSensitivity.replace(/_/g, " ")}

Please generate a comprehensive, personalized packing list with smart quantity calculations and helpful travel tips for ${details.destination}.`;
}

router.post("/generate", async (req: Request, res: Response) => {
  const parsed = GeneratePackingListBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: parsed.error.message,
    });
    return;
  }

  const details = parsed.data;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 4096,
      messages: [
        { role: "system", content: buildSystemPrompt() },
        { role: "user", content: buildUserPrompt(details) },
      ],
    });

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      throw new Error("No content from AI");
    }

    // Extract JSON from markdown code blocks if present
    const jsonMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)```/);
    const jsonStr = jsonMatch ? jsonMatch[1].trim() : rawContent.trim();

    const aiData = JSON.parse(jsonStr) as {
      categories: Array<{
        id: string;
        name: string;
        icon: string;
        items: Array<{ name: string; quantity: number; category: string }>;
      }>;
      travelTips: Array<{
        type: string;
        title: string;
        description: string;
      }>;
    };

    const categories = aiData.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      icon: cat.icon,
      items: cat.items.map((item) => ({
        id: randomUUID(),
        name: item.name,
        quantity: item.quantity || 1,
        category: cat.id,
        checked: false,
      })),
    }));

    const totalItems = categories.reduce(
      (sum, cat) => sum + cat.items.length,
      0
    );

    res.json({
      destination: details.destination,
      categories,
      travelTips: aiData.travelTips || [],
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
