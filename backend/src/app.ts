import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { FRONTEND_URL } from "./config/env.js";
import { logger } from "./config/logger.js";
import authRoutes from "./modules/auth/auth.routes.js";
import ideaRoutes from "./modules/ideas/idea.routes.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());
app.use(pinoHttp({ logger }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({ success: true, message: "IdeaHub API is running" });
});
app.use("/api/auth", authRoutes);
app.use("/api/ideas", ideaRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: "ROUTE_NOT_FOUND", message: "Route not found" },
  });
});

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    logger.error({ err: error }, "Request failed");
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        error: { code: "DUPLICATE_RESOURCE", message: "This value is already in use" },
      });
      return;
    }
    res.status(500).json({
      success: false,
      error: { code: "INTERNAL_SERVER_ERROR", message: "Internal server error" },
    });
  },
);

export default app;
