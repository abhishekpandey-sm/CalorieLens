import { Router } from "express";
import uploadRouter from "./upload.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "CalorieLens API is running.",
  });
});

router.use("/upload", uploadRouter);

export default router;
