
import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ApiError } from "../utils/ApiError";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
      },
    });
    return;
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({
        success: false,
        error: {
          code: "FILE_TOO_LARGE",
          message: "Image must be 5 MB or smaller.",
        },
      });
      return;
    }

    res.status(400).json({
      success: false,
      error: {
        code: "UPLOAD_ERROR",
        message: "There was a problem uploading the image.",
      },
    });
    return;
  }

  console.error("Unhandled server error:", error);

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong on the server.",
    },
  });
};
