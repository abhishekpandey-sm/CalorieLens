
import sharp from "sharp";
import { ApiError } from "../../utils/ApiError";

const MAX_WIDTH = 6000;
const MAX_HEIGHT = 6000;
const MAX_PIXELS = 25_000_000;

const ALLOWED_FORMATS = ["jpeg", "png", "webp"] as const;

type AllowedFormat = (typeof ALLOWED_FORMATS)[number];

export type ValidatedImage = {
  buffer: Buffer;
  format: AllowedFormat;
  mimeType: string;
  width: number;
  height: number;
};

const MIME_TYPES: Record<AllowedFormat, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function validateImage(
  buffer: Buffer
): Promise<ValidatedImage> {
  try {
    const image = sharp(buffer, {
      limitInputPixels: MAX_PIXELS,
      failOn: "warning",
    });

    const metadata = await image.metadata();

    if (
      !metadata.format ||
      !ALLOWED_FORMATS.includes(metadata.format as AllowedFormat)
    ) {
      throw new ApiError(
        "Only JPEG, PNG, and WebP images are supported.",
        400,
        "INVALID_IMAGE"
      );
    }

    if (!metadata.width || !metadata.height) {
      throw new ApiError(
        "Could not determine image dimensions.",
        400,
        "INVALID_IMAGE"
      );
    }

    if (
      metadata.width > MAX_WIDTH ||
      metadata.height > MAX_HEIGHT ||
      metadata.width * metadata.height > MAX_PIXELS
    ) {
      throw new ApiError(
        "Image dimensions are too large.",
        413,
        "IMAGE_TOO_LARGE"
      );
    }

    await image.stats();

    const format = metadata.format as AllowedFormat;

    return {
      buffer,
      format,
      mimeType: MIME_TYPES[format],
      width: metadata.width,
      height: metadata.height,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(
      "The uploaded file is not a valid supported image.",
      400,
      "INVALID_IMAGE"
    );
  }
}
