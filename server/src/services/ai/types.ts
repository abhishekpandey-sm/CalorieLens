import type { ValidatedAnalysis } from "../../validators/analysis.schema";

export type FoodItem = ValidatedAnalysis["foodItems"][number];

export type MealAnalysis = {
  foodItems: FoodItem[];
  totalEstimatedCalories: number;
  totalProtein: number;
  totalCarbohydrates: number;
  totalFat: number;
  notes: string[];
};

export interface FoodAnalyzer {
  analyze(
    buffer: Buffer,
    mimeType: string
  ): Promise<ValidatedAnalysis>;
}
