import { Types } from "mongoose";
import { z } from "zod";
import { AI_API_KEY, AI_BASE_URL, AI_MODEL } from "../../config/env.js";
import { AiUsage } from "./ai-usage.model.js";
import { DomainError } from "./idea.service.js";
import { IDEA_CATEGORIES, type IdeaCategory } from "./idea.model.js";

const DAILY_QUOTA = 10;
const REQUEST_TIMEOUT_MS = 60_000;

const completionSchema = z.object({
  choices: z.array(z.object({
    message: z.object({ content: z.string().nullable().optional() }),
    finish_reason: z.string().nullable().optional(),
  })),
});

const generatedIdeaSchema = z.object({
  title: z.string().trim().min(5).max(120),
  category: z.enum(IDEA_CATEGORIES),
  description: z.string().trim().min(20).max(5000),
});

export interface ExpansionInput {
  prompt: string;
  title: string;
  category?: IdeaCategory;
  description: string;
}

export async function expandIdeaDraft(userId: string, input: ExpansionInput) {
  if (!AI_API_KEY) {
    throw new DomainError(
      "AI_NOT_CONFIGURED",
      "AI writing help is not configured. Add an API key to the backend configuration.",
      503,
    );
  }

  const day = new Date().toISOString().slice(0, 10);
  const usage = await reserveUsage(userId, day);

  try {
    const suggestion = await requestExpansion(input);
    const resetAt = new Date(`${day}T00:00:00.000Z`);
    resetAt.setUTCDate(resetAt.getUTCDate() + 1);
    return {
      suggestion,
      remaining: DAILY_QUOTA - usage.used,
      limit: DAILY_QUOTA,
      resetsAt: resetAt.toISOString(),
    };
  } catch (error) {
    const released = await AiUsage.updateOne(
      { userId: new Types.ObjectId(userId), day, used: { $gt: 0 } },
      { $inc: { used: -1 } },
    );
    if (released.matchedCount !== 1) {
      throw new Error("Failed to release the AI quota reservation");
    }

    if (error instanceof DomainError) throw error;
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new DomainError("AI_TIMEOUT", "The AI request timed out. Please try again.", 504);
    }
    throw new DomainError(
      "AI_PROVIDER_UNAVAILABLE",
      "The AI service could not complete the rewrite. Please try again.",
      502,
    );
  }
}

async function reserveUsage(userId: string, day: string) {
  await AiUsage.init();
  const userObjectId = new Types.ObjectId(userId);
  const filter = {
    userId: userObjectId,
    day,
    used: { $lt: DAILY_QUOTA },
  };
  const existing = await AiUsage.findOneAndUpdate(
    filter,
    { $inc: { used: 1 } },
    { returnDocument: "after" },
  );
  if (existing) return existing;

  const expiresAt = new Date(`${day}T00:00:00.000Z`);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + 31);

  try {
    return await AiUsage.create({
      userId: userObjectId,
      day,
      used: 1,
      expiresAt,
    });
  } catch (error) {
    if (
      !error ||
      typeof error !== "object" ||
      !("code" in error) ||
      error.code !== 11000
    ) {
      throw error;
    }
  }

  const raced = await AiUsage.findOneAndUpdate(
    filter,
    { $inc: { used: 1 } },
    { returnDocument: "after" },
  );
  if (!raced) {
    throw new DomainError(
      "AI_QUOTA_EXCEEDED",
      "You have used all 10 AI generations for today. Your quota resets at midnight UTC.",
      429,
    );
  }
  return raced;
}

async function requestExpansion(input: ExpansionInput) {
  const baseUrl = AI_BASE_URL.replace(/\/+$/, "");
  const host = new URL(AI_BASE_URL).hostname;
  const isOpenRouter = host === "openrouter.ai" || host.endsWith(".openrouter.ai");
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      temperature: 0.4,
      max_tokens: 2048,
      ...(isOpenRouter ? { reasoning: { enabled: false } } : {}),
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            `Create a complete, clear community project proposal using the member's prompt and current draft. Follow the prompt's requested topic, audience, constraints, and tone where possible. Return one JSON object with exactly these fields: "title" (5-120 characters), "category" (one of ${IDEA_CATEGORIES.join(", ")}), and "description" (20-5000 characters). Choose the most suitable category, even if a category was supplied as a starting value. Preserve facts from the prompt and draft; develop a concise, practical proposal without claiming it already exists or promising outcomes. Generate any missing fields. The description should be under 250 words.`,
        },
        {
          role: "user",
          content: JSON.stringify(input),
        },
      ],
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (response.status === 429) {
    throw new DomainError(
      "AI_PROVIDER_LIMIT",
      "The AI service is temporarily rate limiting requests. Please try again later.",
      503,
    );
  }
  if (!response.ok) {
    throw new DomainError(
      "AI_PROVIDER_ERROR",
      "The AI service rejected the rewrite request. Check the backend AI configuration.",
      502,
    );
  }

  const completion = completionSchema.safeParse(await response.json());
  const firstChoice = completion.success ? completion.data.choices[0] : undefined;
  const content = firstChoice?.message.content?.trim();
  if (!content) {
    if (firstChoice?.finish_reason === "length") {
      throw new DomainError(
        "AI_OUTPUT_LIMIT",
        "The AI model used its output token limit before returning a suggestion. Try a model with a lower reasoning budget.",
        502,
      );
    }
    throw new DomainError(
      "AI_INVALID_RESPONSE",
      "The AI service returned an empty or invalid suggestion.",
      502,
    );
  }

  let output: unknown;
  try {
    output = JSON.parse(content);
  } catch {
    throw new DomainError(
      "AI_INVALID_RESPONSE",
      "The AI service returned an invalid suggestion. Please try again.",
      502,
    );
  }
  const suggestion = generatedIdeaSchema.safeParse(output);
  if (!suggestion.success) {
    throw new DomainError(
      "AI_INVALID_RESPONSE",
      "The AI service returned an incomplete suggestion. Please try again.",
      502,
    );
  }
  return suggestion.data;
}
