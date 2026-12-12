import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate } from "react-router";
import { Loading } from "../components/ui/Loading";
import { Notice } from "../components/ui/Notice";
import { useCurrentUser } from "../features/auth/hooks";
import {
  archiveIdea,
  getPendingIdeas,
  getPublishedIdeas,
  getRecentComments,
  removeComment,
  reviewIdea,
  setFeatured,
  unpublishIdea,
} from "../features/ideas/api";
import type { Comment, Idea } from "../features/ideas/types";

type AdminTab = "review" | "published" | "comments";

export function AdminPage() {
  const { data: user, isLoading: authLoading } = useCurrentUser();
  const [tab, setTab] = useState<AdminTab>("review");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const client = useQueryClient();
  const pending = useQuery({ queryKey: ["admin", "pending"], queryFn: getPendingIdeas, enabled: user?.role === "admin" });
  const published = useQuery({ queryKey: ["admin", "published"], queryFn: getPublishedIdeas, enabled: user?.role === "admin" });
  const comments = useQuery({ queryKey: ["admin", "comments"], queryFn: getRecentComments, enabled: user?.role === "admin" });
  const refresh = async () => Promise.all([
    client.invalidateQueries({ queryKey: ["admin"] }),
    client.invalidateQueries({ queryKey: ["ideas"] }),
    client.invalidateQueries({ queryKey: ["my-ideas"] }),
  ]);
  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: async () => {
      setError("");
      await refresh();
    },
    onError: (reason: Error) => setError(reason.message || "That admin action failed."),
  });

  if (authLoading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;

  function action(task: () => Promise<unknown>) {
    run.mutate(task);
  }

  return (
    <section className="wrap max-w-5xl py-10 sm:py-14">
      <p className="eyebrow mb-2">Community care</p>
      <h1 className="text-4xl font-black">Admin dashboard</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Review proposals, keep the published board fresh, and moderate discussions.</p>
      {error && <div className="mt-5"><Notice>{error}</Notice></div>}
      <div className="mt-7 flex flex-wrap gap-2 border-b border-line">
        {([
          ["review", `Review queue${pending.data ? ` (${pending.data.length})` : ""}`],
          ["published", "Published ideas"],
          ["comments", "Discussion"],
        ] as const).map(([key, label]) => (
          <button className={`border-b-2 px-4 py-3 text-sm font-bold ${tab === key ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink"}`} key={key} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === "review" && <IdeaQueue ideas={pending.data ?? []} loading={pending.isLoading} reasons={reasons} setReasons={setReasons} busy={run.isPending} onApprove={(id) => action(() => reviewIdea(id, { status: "approved" }))} onReject={(id) => action(() => reviewIdea(id, { status: "rejected", rejectionReason: reasons[id] ?? "" }))} />}
      {tab === "published" && <PublishedList ideas={published.data ?? []} loading={published.isLoading} busy={run.isPending} onFeature={(id, value) => action(() => setFeatured(id, value))} onUnpublish={(id) => action(() => unpublishIdea(id))} onArchive={(id) => action(() => archiveIdea(id))} />}
      {tab === "comments" && <CommentList comments={comments.data ?? []} loading={comments.isLoading} busy={run.isPending} onRemove={(comment) => {
        const ideaId = typeof comment.ideaId === "string" ? comment.ideaId : comment.ideaId._id;
        action(() => removeComment(ideaId, comment._id));
      }} />}
    </section>
  );
}

function IdeaQueue({
  ideas,
  loading,
  reasons,
  setReasons,
  busy,
  onApprove,
  onReject,
}: {
  ideas: Idea[];
  loading: boolean;
  reasons: Record<string, string>;
  setReasons: (value: Record<string, string>) => void;
  busy: boolean;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  if (loading) return <Loading />;
  if (ideas.length === 0) return <div className="py-12"><Notice tone="success">You’re all caught up. No ideas are waiting for review.</Notice></div>;
  return <div className="mt-5 space-y-4">{ideas.map((idea) => (
    <article className="border border-line bg-surface p-5 sm:p-6" key={idea._id}>
      <div className="flex flex-wrap justify-between gap-2"><span className="eyebrow">{idea.category}</span><span className="text-xs text-muted">submitted {new Date(idea.createdAt).toLocaleDateString()}</span></div>
      <h2 className="mt-2 text-xl font-extrabold">{idea.title}</h2>
      <p className="mt-3 whitespace-pre-line text-sm leading-6 text-ink/80">{idea.description}</p>
      <p className="mt-3 text-xs text-muted">by {typeof idea.userId === "string" ? "Community member" : `${idea.userId.fullName} (@${idea.userId.username})`}</p>
      <label className="mt-5 block text-sm font-bold">Reason (required to reject)<textarea className="field mt-2 min-h-20" maxLength={1000} value={reasons[idea._id] ?? ""} onChange={(event) => setReasons({ ...reasons, [idea._id]: event.target.value })} placeholder="Share actionable feedback with the author." /></label>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-primary px-4 py-2" disabled={busy} onClick={() => onApprove(idea._id)}>Approve & publish</button>
        <button className="btn btn-danger px-4 py-2" disabled={busy || (reasons[idea._id] ?? "").trim().length < 3} onClick={() => onReject(idea._id)}>Reject with feedback</button>
      </div>
    </article>
  ))}</div>;
}

function PublishedList({
  ideas,
  loading,
  busy,
  onFeature,
  onUnpublish,
  onArchive,
}: {
  ideas: Idea[];
  loading: boolean;
  busy: boolean;
  onFeature: (id: string, value: boolean) => void;
  onUnpublish: (id: string) => void;
  onArchive: (id: string) => void;
}) {
  if (loading) return <Loading />;
  if (ideas.length === 0) return <div className="py-12"><Notice tone="info">There are no published ideas to manage yet.</Notice></div>;
  return <div className="mt-5 space-y-3">{ideas.map((idea) => (
    <article className="flex flex-col justify-between gap-4 border border-line bg-surface p-5 sm:flex-row sm:items-center" key={idea._id}>
      <div><span className="eyebrow">{idea.category}{idea.isFeatured ? " · Featured" : ""}</span><Link className="mt-1 block text-lg font-extrabold hover:text-accent" to={`/ideas/${idea._id}`}>{idea.title}</Link><p className="mt-1 text-xs text-muted">{idea.voteCount} votes · {idea.commentCount} comments</p></div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-ghost px-3 py-2" disabled={busy} onClick={() => onFeature(idea._id, !idea.isFeatured)}>{idea.isFeatured ? "Unfeature" : "Feature"}</button>
        <button className="btn btn-ghost px-3 py-2" disabled={busy} onClick={() => onUnpublish(idea._id)}>Unpublish</button>
        <button className="btn btn-danger px-3 py-2" disabled={busy} onClick={() => onArchive(idea._id)}>Archive</button>
      </div>
    </article>
  ))}</div>;
}

function CommentList({
  comments,
  loading,
  busy,
  onRemove,
}: {
  comments: Comment[];
  loading: boolean;
  busy: boolean;
  onRemove: (comment: Comment) => void;
}) {
  if (loading) return <Loading />;
  if (comments.length === 0) return <div className="py-12"><Notice tone="info">No discussions have been started yet.</Notice></div>;
  return <div className="mt-5 divide-y divide-line border-y border-line">{comments.map((comment) => (
    <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-start" key={comment._id}>
      <div><p className="text-sm font-bold">{comment.userId.fullName} <span className="font-normal text-muted">on {typeof comment.ideaId === "string" ? "an idea" : comment.ideaId.title}</span></p><p className="mt-2 whitespace-pre-line text-sm leading-6">{comment.content}</p><p className="mt-1 text-xs text-muted">{new Date(comment.createdAt).toLocaleString()}</p></div>
      <button className="btn btn-danger self-start px-3 py-2" disabled={busy} onClick={() => onRemove(comment)}>Remove</button>
    </div>
  ))}</div>;
}
