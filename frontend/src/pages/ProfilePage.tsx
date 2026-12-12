import { useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { Loading } from "../components/ui/Loading";
import { Notice } from "../components/ui/Notice";
import { useCurrentUser, useUpdateProfile } from "../features/auth/hooks";
import { ApiError } from "../lib/api-client";

export function ProfilePage() {
  const { data: user, isLoading } = useCurrentUser();
  const update = useUpdateProfile();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  if (isLoading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    const form = new FormData(event.currentTarget);
    try {
      await update.mutateAsync({
        fullName: String(form.get("fullName")),
        username: String(form.get("username")),
        bio: String(form.get("bio")),
        avatarUrl: String(form.get("avatarUrl")),
      });
      setSaved(true);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Your profile could not be updated.");
    }
  }

  return (
    <section className="wrap max-w-2xl py-10 sm:py-14">
      <p className="eyebrow mb-2">Account settings</p><h1 className="text-4xl font-black">Your profile</h1>
      <form className="mt-7 space-y-5 border border-line bg-surface p-5 sm:p-8" onSubmit={(event) => void submit(event)}>
        <label className="block text-sm font-bold">Email address<input className="field mt-2 bg-page text-muted" value={user.email} readOnly /></label>
        <label className="block text-sm font-bold">Full name<input className="field mt-2" autoComplete="name" name="fullName" defaultValue={user.fullName} minLength={2} maxLength={60} required disabled={user.role === "admin"} /></label>
        <label className="block text-sm font-bold">Username<input className="field mt-2" autoComplete="username" name="username" defaultValue={user.username} minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" required disabled={user.role === "admin"} /></label>
        <label className="block text-sm font-bold">Biography<textarea className="field mt-2 min-h-28" name="bio" defaultValue={user.bio} maxLength={500} disabled={user.role === "admin"} /></label>
        <label className="block text-sm font-bold">Profile picture URL<input className="field mt-2" name="avatarUrl" type="url" defaultValue={user.avatarUrl} disabled={user.role === "admin"} /></label>
        {user.role === "admin" ? <Notice tone="info">The administrator account is managed through your local backend configuration.</Notice> : (
          <>
            {error && <Notice>{error}</Notice>}
            {saved && <Notice tone="success">Your profile has been updated.</Notice>}
            <button className="btn btn-primary" disabled={update.isPending}>{update.isPending ? "Saving…" : "Save profile"}</button>
          </>
        )}
      </form>
    </section>
  );
}
