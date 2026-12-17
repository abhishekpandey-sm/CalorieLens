
import { geminiProvider } from "./providers/gemini.provider";
import type { MealAnalysis } from "./types";

export async function analyzeFood(
  buffer: Buffer,
  mimeType: string
): Promise<MealAnalysis> {
  const result = await geminiProvider.analyze(buffer, mimeType);

  const totalEstimatedCalories = result.foodItems.reduce(
    (total, item) => total + item.estimatedCalories,
    0
  );

  const totalProtein = result.foodItems.reduce(
    (total, item) => total + item.protein,
    0
  );

  const totalCarbohydrates = result.foodItems.reduce(
    (total, item) => total + item.carbohydrates,
    0
  );

  const totalFat = result.foodItems.reduce(
    (total, item) => total + item.fat,
    0
  );

  return {
    foodItems: result.foodItems,
    totalEstimatedCalories: Math.round(totalEstimatedCalories),
    totalProtein: Number(totalProtein.toFixed(1)),
    totalCarbohydrates: Number(totalCarbohydrates.toFixed(1)),
    totalFat: Number(totalFat.toFixed(1)),
    notes: result.notes,
  };
}
