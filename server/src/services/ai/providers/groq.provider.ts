
import Groq from "groq-sdk";

import { env } from "../../../config/env";
import { ApiError } from "../../../utils/ApiError";
import { FOOD_ANALYSIS_PROMPT } from "../prompts/food-analysis.prompt";
import type { FoodAnalyzer } from "../types";
import { AnalysisSchema } from "../../../validators/analysis.schema";
import { classifyProviderError } from "../../../utils/classify-provider-error";


const groq = new Groq({
  apiKey: env.GROQ_API_KEY,
});

const MODEL = "qwen/qwen3.8-27b";

export const groqProvider: FoodAnalyzer = {
  async analyze(buffer, mimeType) {
    try {
      const imageUrl = `data:${mimeType};base64,${buffer.toString("base64")}`;

      const completion = await groq.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: FOOD_ANALYSIS_PROMPT,
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this food image and return the nutritional information as JSON.",
              },
              {
                type: "image_url",
                image_url: {
                  url: imageUrl,
                },
              },
            ],
          },
        ],
        response_format: {
          type: "json_object",
        },
        temperature: 0.2,
      });

      const content = completion.choices[0]?.message?.content;

      if (!content) {
        throw new ApiError(
          "AI provider returned an empty response.",
          502,
          "INVALID_AI_RESPONSE"
        );
      }

      let parsedResponse: unknown;

      try {
        parsedResponse = JSON.parse(content);
      } catch (error) {
        throw new ApiError(
          "AI provider returned invalid JSON.",
          502,
          "INVALID_AI_RESPONSE",
          { cause: error }
        );
      }

      const validatedResponse = AnalysisSchema.safeParse(parsedResponse);

      if (!validatedResponse.success) {
        throw new ApiError(
          "AI provider returned an invalid analysis format.",
          502,
          "INVALID_AI_RESPONSE",
          { cause: validatedResponse.error }
        );
      }

      return validatedResponse.data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

        console.error("Groq provider error:", error);

        throw classifyProviderError("groq", error);
    }
  },
};
