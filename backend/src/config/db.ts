import mongoose from "mongoose";
import { MONGODB_URI } from "./env.js";
import { logger } from "./logger.js";

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(MONGODB_URI);
  logger.info("MongoDB connected successfully");
}
