
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";

import { ApiError } from "../../../utils/ApiError";
import { AIProviderError } from "../errors/ai-provider.error";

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


  

  test("classifies Gemini 503 errors as retryable", async () => {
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

    expect(thrownError).toBeInstanceOf(AIProviderError);

    if (!(thrownError instanceof AIProviderError)) {
        throw new Error("Expected AIProviderError");
    }

    expect(thrownError.provider).toBe("gemini");
    expect(thrownError.retryable).toBe(true);
    expect(thrownError.statusCode).toBe(503);
    expect(thrownError.cause).toBe(originalError);

    expect(consoleSpy).toHaveBeenCalledWith(
        "Gemini provider error:",
        originalError
    );

    consoleSpy.mockRestore();
  });





  test("classifies Gemini 429 errors as retryable", async () => {
    const originalError = new MockGeminiApiError(
        "Rate limit exceeded",
        429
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

    expect(thrownError).toBeInstanceOf(AIProviderError);

    if (!(thrownError instanceof AIProviderError)) {
        throw new Error("Expected AIProviderError");
    }

    expect(thrownError.provider).toBe("gemini");
    expect(thrownError.retryable).toBe(true);
    expect(thrownError.statusCode).toBe(429);
    expect(thrownError.cause).toBe(originalError);

    expect(consoleSpy).toHaveBeenCalledWith(
        "Gemini provider error:",
        originalError
    );

    consoleSpy.mockRestore();
  });




  test("classifies unexpected errors as non-retryable", async () => {
    const originalError = new Error("Unexpected provider failure");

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

    expect(thrownError).toBeInstanceOf(AIProviderError);

    if (!(thrownError instanceof AIProviderError)) {
        throw new Error("Expected AIProviderError");
    }

    expect(thrownError.provider).toBe("gemini");
    expect(thrownError.retryable).toBe(false);
    expect(thrownError.statusCode).toBeUndefined();
    expect(thrownError.cause).toBe(originalError);

    expect(consoleSpy).toHaveBeenCalledWith(
        "Gemini provider error:",
        originalError
    );

    consoleSpy.mockRestore();
  });




  test("classifies unexpected errors as non-retryable", async () => {
    const originalError = new Error("Unexpected provider failure");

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

    expect(thrownError).toBeInstanceOf(AIProviderError);

    if (!(thrownError instanceof AIProviderError)) {
        throw new Error("Expected AIProviderError");
    }

    expect(thrownError.provider).toBe("gemini");
    expect(thrownError.retryable).toBe(false);
    expect(thrownError.statusCode).toBeUndefined();
    expect(thrownError.cause).toBe(originalError);

    expect(consoleSpy).toHaveBeenCalledWith(
        "Gemini provider error:",
        originalError
    );

    consoleSpy.mockRestore();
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
