import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/env.js";

function unauthorized(res: Response, code: string, message: string): void {
  res.status(401).json({ success: false, error: { code, message } });
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.token;
  if (!token) {
    unauthorized(res, "UNAUTHORIZED", "Authentication required");
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      (decoded.role !== "member" && decoded.role !== "admin")
    ) {
      unauthorized(res, "INVALID_TOKEN", "Invalid or expired token");
      return;
    }

    req.user = { id: decoded.sub, role: decoded.role };
    next();
  } catch {
    unauthorized(res, "INVALID_TOKEN", "Invalid or expired token");
  }
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.token;
  if (!token) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (
      typeof decoded !== "string" &&
      typeof decoded.sub === "string" &&
      (decoded.role === "member" || decoded.role === "admin")
    ) {
      req.user = { id: decoded.sub, role: decoded.role };
    }
  } catch {
    // Public routes remain available when a stale or invalid cookie is present.
  }
  next();
}
