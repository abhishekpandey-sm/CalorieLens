
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";

import { ApiError } from "../../../utils/ApiError";

const generateContent = mock( 
    async () => ({ text: "" })
);

class MockGeminiApiError extends Error {
  constructor( message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}


mock.module("@google/genai", () => ({
  GoogleGenAI: class {
    models = {
      generateContent
    };
  },

  ApiError: MockGeminiApiError,

  Type: {
    OBJECT: "OBJECT",
    ARRAY: "ARRAY",
    STRING: "STRING",
    NUMBER: "NUMBER",
  },
}));



const { geminiProvider } = await import("./gemini.provider");

const buffer = Buffer.from("fake image data");
const mimeType = "image/jpeg";

const validResponse = {
  foodItems: [
    {
      name: "Apple",
      quantity: 1,
      unit: "medium",
      estimatedCalories: 95,
      protein: 0.5,
      carbohydrates: 25,
      fat: 0.3,
    },
  ],
  notes: [],
};

describe("Gemini provider", () => {
  beforeEach(() => {
    generateContent.mockReset();
  });

  afterEach(() => {
    mock.restore();
  });

  test("preserves Gemini 503 errors", async () => {
    const originalError = new MockGeminiApiError(
      "Service unavailable",
      503
    );

    generateContent.mockRejectedValueOnce(originalError);

    const consoleSpy = spyOn(console, "error").mockImplementation(
      () => {}
    );

    let thrownError: unknown;

    try {
      await geminiProvider.analyze(buffer, mimeType);
    } catch (error) {
      thrownError = error;
    }

    expect(thrownError).toBeInstanceOf(ApiError);

    if (!(thrownError instanceof ApiError)) {
      throw new Error("Expected ApiError");
    }

    expect(thrownError.statusCode).toBe(502);
    expect(thrownError.code).toBe("AI_SERVICE_ERROR");
    expect(thrownError.cause).toBe(originalError);

    expect(consoleSpy).toHaveBeenCalledWith(
      "Gemini provider error:",
      {
        providerStatus: 503,
        error: originalError,
      }
    );

    consoleSpy.mockRestore();
  });

  test("preserves Gemini 429 errors", async () => {
    const originalError = new MockGeminiApiError(
      "Rate limit exceeded",
      429
    );

    generateContent.mockRejectedValueOnce(originalError);

    const consoleSpy = spyOn(console, "error").mockImplementation(
      () => {}
    );

    try {
      await geminiProvider.analyze(buffer, mimeType);
      throw new Error("Expected analysis to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);

      if (error instanceof ApiError) {
        expect(error.code).toBe("AI_SERVICE_ERROR");
        expect(error.cause).toBe(originalError);
      }
    }

    expect(consoleSpy).toHaveBeenCalledWith(
      "Gemini provider error:",
      {
        providerStatus: 429,
        error: originalError,
      }
    );

    consoleSpy.mockRestore();
  });

  test("handles non-Gemini errors", async () => {
    const originalError = new Error("Unexpected network failure");

    generateContent.mockRejectedValueOnce(originalError);

    const consoleSpy = spyOn(console, "error").mockImplementation(
      () => {}
    );

    try {
      await geminiProvider.analyze(buffer, mimeType);
      throw new Error("Expected analysis to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);

      if (error instanceof ApiError) {
        expect(error.code).toBe("AI_SERVICE_ERROR");
        expect(error.cause).toBe(originalError);
      }
    }

    expect(consoleSpy).toHaveBeenCalledWith(
      "Gemini provider error:",
      {
        providerStatus: undefined,
        error: originalError,
      }
    );

    consoleSpy.mockRestore();
  });

  test("preserves INVALID_AI_RESPONSE for invalid JSON", async () => {
    generateContent.mockResolvedValueOnce({
      text: "{ invalid json",
    });

    try {
      await geminiProvider.analyze(buffer, mimeType);
      throw new Error("Expected analysis to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);

      if (error instanceof ApiError) {
        expect(error.statusCode).toBe(502);
        expect(error.code).toBe("INVALID_AI_RESPONSE");
      }
    }
  });

  test("returns validated analysis for a successful response", async () => {
    generateContent.mockResolvedValueOnce({
      text: JSON.stringify(validResponse),
    });

    const result = await geminiProvider.analyze(buffer, mimeType);

    expect(result).toEqual(validResponse);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
});
