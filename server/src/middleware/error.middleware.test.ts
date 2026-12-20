
import { describe, expect, mock, test, beforeEach, afterEach } from "bun:test";
import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError";
import { errorMiddleware } from "./error.middleware";

describe("Error middleware", () => {
  let status: ReturnType<typeof mock>;
  let json: ReturnType<typeof mock>;
  let res: Response;

  beforeEach(() => {
    status = mock();
    json = mock();

    res = {
      status,
      json,
    } as unknown as Response;

    status.mockReturnValue(res);
  });

  test("returns a safe response for AI service errors", () => {
    const originalError = new Error(
      "Gemini API failed: secret-api-key"
    );

    const error = new ApiError(
      "Food analysis service is currently unavailable.",
      502,
      "AI_SERVICE_ERROR",
      { cause: originalError }
    );

    errorMiddleware(
      error,
      {} as Request,
      res,
      mock() as NextFunction
    );

    expect(status).toHaveBeenCalledWith(502);

    expect(json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: "AI_SERVICE_ERROR",
        message: "Food analysis service is currently unavailable.",
      },
    });

    const responseBody = JSON.stringify(json.mock.calls[0]?.[0]);

    expect(responseBody).not.toContain("secret-api-key");
    expect(responseBody).not.toContain("Gemini API failed");
  });

  test("returns a safe response for unexpected errors", () => {
    const originalError = new Error("Internal database details");

    const consoleSpy = mock(() => {});

    const originalConsoleError = console.error;
    console.error = consoleSpy;

    try {
      errorMiddleware(
        originalError,
        {} as Request,
        res,
        mock() as NextFunction
      );

      expect(status).toHaveBeenCalledWith(500);

      expect(json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Something went wrong on the server.",
        },
      });
    } finally {
      console.error = originalConsoleError;
    }
  });
});

