
import { describe, expect, test } from "bun:test";
import { ApiError } from "./ApiError";

describe("ApiError", () => {
  test("should preserve the application status code", () => {
    const error = new ApiError(
      "Food analysis failed.",
      502,
      "AI_SERVICE_ERROR"
    );

    expect(error.statusCode).toBe(502);
  });

  test("should preserve the application error code", () => {
    const error = new ApiError(
      "Food analysis failed.",
      502,
      "AI_SERVICE_ERROR"
    );

    expect(error.code).toBe("AI_SERVICE_ERROR");
  });

  test("should preserve the original error as its cause", () => {
    const originalError = new Error("Gemini service unavailable.");

    const error = new ApiError(
      "Food analysis service is currently unavailable.",
      502,
      "AI_SERVICE_ERROR",
      { cause: originalError }
    );

    expect(error.cause).toBe(originalError);
  });
});
