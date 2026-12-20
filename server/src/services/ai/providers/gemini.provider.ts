
import { GoogleGenAI, Type, ApiError as GeminiApiError } from "@google/genai";
import { env } from "../../../config/env";
import { ApiError } from "../../../utils/ApiError";
import { AnalysisSchema } from "../../../validators/analysis.schema";
import type { FoodAnalyzer } from "../types";

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

const MODEL = "gemini-3.8-flash";

const prompt = `
You are a food analysis assistant.

Analyze the food in the provided image.

Identify every visible food item and estimate:
- Name
- Quantity
- Unit
- Calories in kcal
- Protein in grams
- Carbohydrates in grams
- Fat in grams

Rules:
1. Estimate portions based on visible evidence.
2. Do not claim exact nutritional measurements.
3. Do not invent ingredients that cannot reasonably be identified.
4. Return non-negative nutritional values.
5. Include notes about uncertain portions or ingredients.
6. If no food is identifiable, do not invent food items.
`;

export const geminiProvider: FoodAnalyzer = {
  async analyze(buffer, mimeType) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: [
          prompt,
          {
            inlineData: {
              data: buffer.toString("base64"),
              mimeType,
            },
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              foodItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    quantity: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                    estimatedCalories: { type: Type.NUMBER },
                    protein: { type: Type.NUMBER },
                    carbohydrates: { type: Type.NUMBER },
                    fat: { type: Type.NUMBER },
                  },
                  required: [
                    "name",
                    "quantity",
                    "unit",
                    "estimatedCalories",
                    "protein",
                    "carbohydrates",
                    "fat",
                  ],
                },
              },
              notes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["foodItems", "notes"],
          },
        },
      });

      if (!response.text) {
        throw new ApiError(
          "AI returned an empty response.",
          502,
          "INVALID_AI_RESPONSE"
        );
      }

      let parsed: unknown;

      try {
        parsed = JSON.parse(response.text);
      } catch {
        throw new ApiError(
          "AI returned invalid JSON.",
          502,
          "INVALID_AI_RESPONSE"
        );
      }

      const result = AnalysisSchema.safeParse(parsed);

      if (!result.success) {
        throw new ApiError(
          "AI returned data in an unexpected format.",
          502,
          "INVALID_AI_RESPONSE"
        );
      }

      return result.data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      const providerStatus = error instanceof GeminiApiError ? error.status : undefined;

        console.error("Gemini provider error:", {
            providerStatus,
            error,
        });

      throw new ApiError(
        "Food analysis service is currently unavailable.",
        502,
        "AI_SERVICE_ERROR",
        {cause: error}
      );
    }
  },
};
