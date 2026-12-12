import { config } from "dotenv";
import { createHash } from "node:crypto";
import { z } from "zod";

config({ quiet: true });

function readEnv<T>(name: string, schema: z.ZodType<T>, fallback?: string): T {
  const result = schema.safeParse(process.env[name] ?? fallback);
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? "invalid value";
    throw new Error(`Invalid environment variable '${name}': ${message}`);
  }
  return result.data;
}

export const NODE_ENV = readEnv(
  "NODE_ENV",
  z.enum(["development", "production", "test"]),
  "development",
);
export const PORT = readEnv("PORT", z.coerce.number().int().positive(), "3000");
export const FRONTEND_URL = readEnv(
  "FRONTEND_URL",
  z.url(),
  "http://localhost:5173",
);
export const MONGODB_URI = readEnv("MONGODB_URI", z.string().min(1));
export const JWT_SECRET = readEnv("JWT_SECRET", z.string().min(32));
export const JWT_EXPIRES_IN = readEnv(
  "JWT_EXPIRES_IN",
  z.coerce.number().int().positive(),
  "3600",
);
export const ADMIN_EMAIL = readEnv(
  "ADMIN_EMAIL",
  z.email().transform((email) => email.toLowerCase()),
);
export const ADMIN_PASSWORD = readEnv(
  "ADMIN_PASSWORD",
  z.string().min(8, "must be at least 8 characters"),
);
export const AI_API_KEY = readEnv("AI_API_KEY", z.string(), "");
export const AI_BASE_URL = readEnv(
  "AI_BASE_URL",
  z.url(),
  "https://api.openai.com/v1",
);
export const AI_MODEL = readEnv("AI_MODEL", z.string().min(1), "gpt-4o-mini");
export const ADMIN_USER_ID = createHash("sha256")
  .update(ADMIN_EMAIL)
  .digest("hex")
  .slice(0, 24);
