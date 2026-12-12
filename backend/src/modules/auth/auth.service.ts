import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_USER_ID,
} from "../../config/env.js";
import { User } from "../users/user.model.js";
import { generateToken } from "../../utils/jwt.js";
import type {
  LoginInput,
  ProfileInput,
  RegisterInput,
} from "./auth.validation.js";

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  bio: string;
  avatarUrl: string;
  role: "member" | "admin";
}

function toPublicUser(user: {
  id: string;
  username: string;
  email: string;
  fullName: string;
  bio: string;
  avatarUrl: string;
  role: "member" | "admin";
}): PublicUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    role: user.role,
  };
}

export async function register(data: RegisterInput) {
  const existing = await User.findOne({
    $or: [{ email: data.email }, { username: data.username.toLowerCase() }],
  });
  if (existing) {
    throw new Error(existing.email === data.email ? "EMAIL_EXISTS" : "USERNAME_EXISTS");
  }

  const user = await User.create({
    ...data,
    username: data.username.toLowerCase(),
    password: await bcrypt.hash(data.password, 12),
    role: "member",
  });
  return { token: generateToken(user.id, "member"), user: toPublicUser(user) };
}

export async function login(data: LoginInput) {
  const user = await User.findOne({ email: data.email }).select("+password");
  if (user && (await bcrypt.compare(data.password, user.password))) {
    return {
      token: generateToken(user.id, user.role),
      user: toPublicUser(user),
    };
  }

  if (
    !user &&
    data.email === ADMIN_EMAIL &&
    secureCompare(data.password, ADMIN_PASSWORD)
  ) {
    return {
      token: generateToken(ADMIN_USER_ID, "admin"),
      user: {
        id: ADMIN_USER_ID,
        username: "admin",
        email: ADMIN_EMAIL,
        fullName: "Administrator",
        bio: "",
        avatarUrl: "",
        role: "admin" as const,
      },
    };
  }

  throw new Error("INVALID_CREDENTIALS");
}

export async function getCurrentUser(userId: string): Promise<PublicUser | null> {
  if (userId === ADMIN_USER_ID) {
    return {
      id: ADMIN_USER_ID,
      username: "admin",
      email: ADMIN_EMAIL,
      fullName: "Administrator",
      bio: "",
      avatarUrl: "",
      role: "admin",
    };
  }
  const user = await User.findById(userId);
  return user ? toPublicUser(user) : null;
}

export async function updateProfile(userId: string, data: ProfileInput) {
  const normalizedUsername = data.username.toLowerCase();
  const existing = await User.findOne({
    username: normalizedUsername,
    _id: { $ne: userId },
  });
  if (existing) throw new Error("USERNAME_EXISTS");

  const user = await User.findByIdAndUpdate(
    userId,
    { ...data, username: normalizedUsername },
    { new: true, runValidators: true },
  );
  return user ? toPublicUser(user) : null;
}

function secureCompare(value: string, expected: string): boolean {
  const valueBuffer = Buffer.from(value);
  const expectedBuffer = Buffer.from(expected);
  return (
    valueBuffer.length === expectedBuffer.length &&
    timingSafeEqual(valueBuffer, expectedBuffer)
  );
}
