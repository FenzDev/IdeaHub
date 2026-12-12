import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { Notice } from "../components/ui/Notice";
import { useCurrentUser, useLogin, useSignUp } from "../features/auth/hooks";
import { ApiError } from "../lib/api-client";

export function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [error, setError] = useState("");
  const login = useLogin();
  const signUp = useSignUp();
  const { data: user } = useCurrentUser();
  const navigate = useNavigate();
  const pending = login.isPending || signUp.isPending;

  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/"} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      if (isSignup) {
        await signUp.mutateAsync({
          username: String(form.get("username")),
          email: String(form.get("email")),
          fullName: String(form.get("fullName")),
          password: String(form.get("password")),
        });
      } else {
        await login.mutateAsync({
          email: String(form.get("email")),
          password: String(form.get("password")),
        });
      }
      navigate("/");
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <section className="wrap grid min-h-[70vh] place-items-center py-10">
      <div className="w-full max-w-md border border-line bg-surface p-6 shadow-[6px_6px_0_var(--line)] sm:p-9">
        <p className="eyebrow mb-3">{isSignup ? "Your next big thing starts here" : "Good to see you again"}</p>
        <h1 className="text-3xl font-black">{isSignup ? "Join IdeaHub" : "Welcome back"}</h1>
        <p className="mt-2 text-sm text-muted">{isSignup ? "Create your account and add your voice." : "Log in to continue the conversation."}</p>
        <form className="mt-7 space-y-4" onSubmit={(event) => void submit(event)}>
          {isSignup && <label className="block text-sm font-bold">Full name<input className="field mt-2" autoComplete="name" name="fullName" minLength={2} maxLength={60} required /></label>}
          {isSignup && <label className="block text-sm font-bold">Username<input className="field mt-2" autoComplete="username" name="username" minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" required /></label>}
          <label className="block text-sm font-bold">Email<input className="field mt-2" autoComplete="email" name="email" type="email" required /></label>
          <label className="block text-sm font-bold">Password<input className="field mt-2" autoComplete={isSignup ? "new-password" : "current-password"} name="password" type="password" minLength={isSignup ? 8 : 1} maxLength={72} required /></label>
          {error && <Notice>{error}</Notice>}
          <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Please wait…" : isSignup ? "Create account" : "Log in"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          {isSignup ? "Already a member? " : "New to IdeaHub? "}
          <Link className="font-bold text-accent hover:underline" to={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create an account"}</Link>
        </p>
      </div>
    </section>
  );
}
