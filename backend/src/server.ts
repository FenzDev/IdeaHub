import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import { PORT } from "./config/env.js";
import { logger } from "./config/logger.js";

async function startServer(): Promise<void> {
  await connectDatabase();
  const server = app.listen(PORT, () => {
    logger.info(`IdeaHub API running on port ${PORT}`);
  });

  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.on(signal, () => {
      logger.info(`${signal} received. Closing server...`);
      server.close(() => {
        logger.info("HTTP server closed");
        process.exit(0);
      });
    });
  }
}

startServer().catch((error: unknown) => {
  logger.error({ err: error }, "Failed to start server");
  process.exitCode = 1;
});
