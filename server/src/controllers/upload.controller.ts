
import type { Request, Response } from "express";
import { ApiError } from "../utils/ApiError";
import { validateImage } from "../services/image/validateImage";
import { analyzeFood } from "../services/ai/analyze.service";

export async function uploadController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.file) {
    throw new ApiError(
      "Please upload an image.",
      400,
      "FILE_REQUIRED"
    );
  }

  const image = await validateImage(req.file.buffer);

  const analysis = await analyzeFood(
    image.buffer,
    image.mimeType
  );

  res.status(200).json({
    success: true,
    data: analysis,
  });
}
