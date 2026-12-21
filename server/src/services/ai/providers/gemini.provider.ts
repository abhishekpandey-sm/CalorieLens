
import { GoogleGenAI, Type, ApiError as GeminiApiError } from "@google/genai";
import { env } from "../../../config/env";
import { ApiError } from "../../../utils/ApiError";
import { AnalysisSchema } from "../../../validators/analysis.schema";
import type { FoodAnalyzer } from "../types";
import { FOOD_ANALYSIS_PROMPT } from "../prompts/food-analysis.prompt";
import { classifyProviderError } from "../../../utils/classify-provider-error";


const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

const MODEL = "gemini-3.8-flash";

const prompt = FOOD_ANALYSIS_PROMPT;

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

        console.error("Gemini provider error:", error);

        throw classifyProviderError("gemini", error);
    }
  },
};
