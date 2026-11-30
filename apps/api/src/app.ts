import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { healthRouter } from "./routes/health.js";
import { errorHandler, notFound } from "./middleware/errors.js";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.get("/api/v1", (_req, res) => res.json({ name: "GrantPilot API", version: "1.0.0" }));
app.use("/api/v1/health", healthRouter);
app.use(notFound);
app.use(errorHandler);
