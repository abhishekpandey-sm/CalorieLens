
import express from "express";
import cors from "cors";

import { env } from "./config/env";
import apiRouter from "./routes";
import { errorMiddleware } from "./middleware/error.middleware";

const app = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
  })
);

app.use(express.json());


app.use("/api", apiRouter);

// Error handling (must come after routes)
app.use(errorMiddleware);

// Start server
app.listen(env.PORT, () => {
  console.log(`CalorieLens API running on port ${env.PORT}`);
});
