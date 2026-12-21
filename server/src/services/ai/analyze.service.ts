
import { ApiError } from "../../utils/ApiError";
import { AIProviderError } from "./errors/ai-provider.error";

import { retry } from "../../utils/retry";

import { geminiProvider } from "./providers/gemini.provider";
import { groqProvider } from "./providers/groq.provider";

import type { ValidatedAnalysis } from "../../validators/analysis.schema";
import type { MealAnalysis } from "./types";


function shouldUseFallback(error: unknown): boolean {
  if (
    error instanceof ApiError &&
    error.code === "INVALID_AI_RESPONSE"
  ) {
    return true;
  }

  return (
    error instanceof AIProviderError &&
    error.fallbackEligible
  );
}

async function getAnalysis(
  buffer: Buffer,
  mimeType: string
): Promise<ValidatedAnalysis> {
  try {
    return await retry(
      () => geminiProvider.analyze(buffer, mimeType),
      {
        maxAttempts: 3,
        baseDelayMs: 500,
      }
    );
  } catch (geminiError) {
    if (!shouldUseFallback(geminiError)) {
      throw geminiError;
    }

    console.warn("Gemini analysis failed. Switching to Groq.");

    try {
      return await groqProvider.analyze(buffer, mimeType);
    } catch (groqError) {
      console.error("Both AI providers failed.", {
        geminiError,
        groqError,
      });

      throw new ApiError(
        "Food analysis is currently unavailable.",
        502,
        "AI_SERVICE_ERROR",
        { cause: groqError }
      );
    }
  }
}

export async function analyzeFood(
  buffer: Buffer,
  mimeType: string
): Promise<MealAnalysis> {
  const analysis = await getAnalysis(buffer, mimeType);

  const totals = analysis.foodItems.reduce(
    (accumulator, item) => ({
      calories: accumulator.calories + item.estimatedCalories,
      protein: accumulator.protein + item.protein,
      carbohydrates:
        accumulator.carbohydrates + item.carbohydrates,
      fat: accumulator.fat + item.fat,
    }),
    {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
    }
  );

  return {
    foodItems: analysis.foodItems,
    totalEstimatedCalories: Math.round(totals.calories),
    totalProtein: Number(totals.protein.toFixed(1)),
    totalCarbohydrates: Number(totals.carbohydrates.toFixed(1)),
    totalFat: Number(totals.fat.toFixed(1)),
    notes: analysis.notes,
  };
}
