
import { Router } from "express";
import multer from "multer";
import { ApiError } from "../utils/ApiError";
import { uploadController } from "../controllers/upload.controller";

const router = Router();

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(
        new ApiError(
          "Only JPEG, PNG, and WebP images are allowed.",
          400,
          "INVALID_FILE_TYPE"
        )
      );
      return;
    }

    callback(null, true);
  },
});

router.post(
  "/",
  upload.single("image"),
  uploadController
);

export default router;
