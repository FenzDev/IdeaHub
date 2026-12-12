import jwt from "jsonwebtoken";
import { JWT_EXPIRES_IN, JWT_SECRET } from "../config/env.js";
import type { UserRole } from "../modules/users/user.model.js";

export function generateToken(userId: string, role: UserRole): string {
  return jwt.sign({ role }, JWT_SECRET, {
    subject: userId,
    expiresIn: JWT_EXPIRES_IN,
  });
}
