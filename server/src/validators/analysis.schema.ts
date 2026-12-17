import { z } from "zod";

export const FoodItemSchema = z.object({
  name: z.string().min(1),
  quantity: z.number().finite().positive(),
  unit: z.string().min(1),
  estimatedCalories: z.number().finite().nonnegative(),
  protein: z.number().finite().nonnegative(),
  carbohydrates: z.number().finite().nonnegative(),
  fat: z.number().finite().nonnegative(),
});

export const AnalysisSchema = z.object({
  foodItems: z.array(FoodItemSchema).min(1),
  notes: z.array(z.string()),
});

export type ValidatedAnalysis = z.infer<typeof AnalysisSchema>;
