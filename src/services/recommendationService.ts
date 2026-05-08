import OpenAI from "openai";
import { z } from "zod";

import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import type { ParsedOrder, Recommendation } from "../types/order";

const recommendationSchema = z.object({
  recommendations: z
    .array(
      z.object({
        productId: z.string().min(1),
        reason: z.string().min(1),
      }),
    )
    .max(3),
});

const openaiClient = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
});

/**
 * Generates recommendations from seeded catalog based on purchased items.
 */
export async function generateRecommendations(order: ParsedOrder): Promise<Recommendation[]> {
  const purchasedKeys = new Set(order.items.map((item) => `${item.sku}|${item.name}`.toLowerCase()));

  const products = await prisma.product.findMany({
    where: {
      active: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  const candidates = products.filter(
    (product) => !purchasedKeys.has(`${product.sku}|${product.name}`.toLowerCase()),
  );

  if (candidates.length === 0) {
    return [];
  }

  try {
    const completion = await openaiClient.responses.create({
      model: env.OPENAI_MODEL,
      input: [
        {
          role: "system",
          content:
            "Choose up to 3 relevant product recommendations from the provided candidate catalog. Return JSON only with recommendations[{productId,reason}].",
        },
        {
          role: "user",
          content: `Purchased items:\n${JSON.stringify(order.items)}\n\nCandidate catalog:\n${JSON.stringify(
            candidates.map((candidate) => ({
              productId: candidate.id,
              sku: candidate.sku,
              name: candidate.name,
              category: candidate.category,
              tags: candidate.tags,
              price: candidate.price,
            })),
          )}`,
        },
      ],
      text: {
        format: {
          type: "json_object",
        },
      },
    });

    if (!completion.output_text) {
      throw new Error("OpenAI returned empty output");
    }

    const parsed = recommendationSchema.parse(JSON.parse(completion.output_text));
    const recommendationMap = new Map(parsed.recommendations.map((rec) => [rec.productId, rec.reason]));

    const result = candidates
      .filter((candidate) => recommendationMap.has(candidate.id))
      .slice(0, 3)
      .map((candidate) => ({
        productId: candidate.id,
        sku: candidate.sku,
        name: candidate.name,
        category: candidate.category,
        price: `${candidate.currency.toUpperCase()} ${(candidate.price / 100).toFixed(2)}`,
        reason: recommendationMap.get(candidate.id) ?? "Popular with similar buyers.",
      }));

    return result;
  } catch (error) {
    console.warn("OpenAI recommendations failed, sending confirmation without recommendations", error);
    return [];
  }
}
