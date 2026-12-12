import { z } from "zod";

export const registerSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/),
  email: z.email().transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(72),
  fullName: z.string().trim().min(2).max(60),
});

export const loginSchema = z.object({
  email: z.email().transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(72),
});

export const profileSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/),
  fullName: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(500),
  avatarUrl: z.union([z.literal(""), z.url()]),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
