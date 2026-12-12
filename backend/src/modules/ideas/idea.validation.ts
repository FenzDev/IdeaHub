import { z } from "zod";
import { IDEA_CATEGORIES } from "./idea.model.js";

export const ideaInputSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(20).max(5000),
  category: z.enum(IDEA_CATEGORIES),
});

export const reviewSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("approved") }),
  z.object({
    status: z.literal("rejected"),
    rejectionReason: z.string().trim().min(3).max(1000),
  }),
]);

export const commentSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

export const ideaExpansionSchema = z.object({
  title: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(5000).optional().default(""),
  category: z.enum(IDEA_CATEGORIES).optional(),
}).refine(
  (input) => input.title.length >= 3 || input.description.length >= 3,
  "Enter at least a few words in the title or description to get started",
);
