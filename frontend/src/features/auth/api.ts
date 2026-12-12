import { api } from "../../lib/api-client";
import type { LoginInput, SignUpInput, User } from "./types";

export async function getCurrentUser(): Promise<User> {
  const result = await api<{ user: User }>("/auth/me");
  return result.user;
}

export async function login(input: LoginInput): Promise<User> {
  const result = await api<{ user: User }>("/auth/login", {
    method: "POST",
    body: input,
  });
  return result.user;
}

export async function signUp(input: SignUpInput): Promise<User> {
  const result = await api<{ user: User }>("/auth/register", {
    method: "POST",
    body: input,
  });
  return result.user;
}

export function logout(): Promise<void> {
  return api("/auth/logout", { method: "POST" });
}

export async function updateProfile(
  input: Pick<User, "username" | "fullName" | "bio" | "avatarUrl">,
): Promise<User> {
  const result = await api<{ user: User }>("/auth/me", {
    method: "PUT",
    body: input,
  });
  return result.user;
}
