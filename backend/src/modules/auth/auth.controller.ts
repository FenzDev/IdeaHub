import type { Request, Response, NextFunction } from "express";
import { NODE_ENV } from "../../config/env.js";
import * as authService from "./auth.service.js";
import {
  loginSchema,
  profileSchema,
  registerSchema,
} from "./auth.validation.js";

const cookieOptions = {
  httpOnly: true,
  secure: NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 24 * 60 * 60 * 1000,
  path: "/",
};

function validationError(res: Response, message: string): void {
  res.status(400).json({
    success: false,
    error: { code: "VALIDATION_ERROR", message },
  });
}

export async function register(req: Request, res: Response, next: NextFunction) {
  const input = registerSchema.safeParse(req.body);
  if (!input.success) {
    validationError(res, input.error.issues[0]?.message ?? "Invalid registration data");
    return;
  }

  try {
    const result = await authService.register(input.data);
    res.cookie("token", result.token, cookieOptions);
    res.status(201).json({ success: true, data: { user: result.user } });
  } catch (error) {
    if (error instanceof Error && ["EMAIL_EXISTS", "USERNAME_EXISTS"].includes(error.message)) {
      res.status(409).json({
        success: false,
        error: {
          code: error.message,
          message: error.message === "EMAIL_EXISTS" ? "Email is already registered" : "Username is already taken",
        },
      });
      return;
    }
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  const input = loginSchema.safeParse(req.body);
  if (!input.success) {
    validationError(res, input.error.issues[0]?.message ?? "Invalid login data");
    return;
  }

  try {
    const result = await authService.login(input.data);
    res.cookie("token", result.token, cookieOptions);
    res.status(200).json({ success: true, data: { user: result.user } });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_CREDENTIALS") {
      res.status(401).json({
        success: false,
        error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
      });
      return;
    }
    next(error);
  }
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie("token", {
    httpOnly: true,
    secure: NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  res.status(200).json({ success: true, message: "Logged out successfully" });
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.getCurrentUser(req.user!.id);
    if (!user) {
      res.status(404).json({
        success: false,
        error: { code: "USER_NOT_FOUND", message: "User not found" },
      });
      return;
    }
    res.status(200).json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const input = profileSchema.safeParse(req.body);
  if (!input.success) {
    validationError(res, input.error.issues[0]?.message ?? "Invalid profile data");
    return;
  }

  try {
    const user = await authService.updateProfile(req.user!.id, input.data);
    if (!user) {
      res.status(404).json({
        success: false,
        error: { code: "USER_NOT_FOUND", message: "User not found" },
      });
      return;
    }
    res.status(200).json({ success: true, data: { user } });
  } catch (error) {
    if (error instanceof Error && error.message === "USERNAME_EXISTS") {
      res.status(409).json({
        success: false,
        error: { code: "USERNAME_EXISTS", message: "Username is already taken" },
      });
      return;
    }
    next(error);
  }
}
