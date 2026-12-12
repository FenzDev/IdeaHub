import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, Link, Navigate } from "react-router";
import { Loading } from "../components/ui/Loading";
import { Notice } from "../components/ui/Notice";
import { useCurrentUser } from "../features/auth/hooks";
import { getMyIdeas, withdrawIdea } from "../features/ideas/api";
import type { IdeaStatus } from "../features/ideas/types";

const statusLabels: Record<IdeaStatus, string> = {
  pending: "Awaiting review",
  approved: "Published",
  rejected: "Needs changes",
  archived: "Archived",
};

export function MyIdeasPage() {
  const { data: user, isLoading: authLoading } = useCurrentUser();
  const location = useLocation();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["my-ideas"],
    queryFn: getMyIdeas,
    enabled: user?.role === "member",
  });
  const remove = useMutation({
    mutationFn: withdrawIdea,
    onSuccess: () => client.invalidateQueries({ queryKey: ["my-ideas"] }),
  });

  if (authLoading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "member") return <Navigate to="/" replace />;

  return (
    <section className="wrap max-w-4xl py-10 sm:py-14">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="eyebrow mb-2">Your proposals</p><h1 className="text-4xl font-black">My ideas</h1></div>
        <Link className="btn btn-primary" to="/ideas/new">+ Propose an idea</Link>
      </div>
      {location.state?.submitted && <div className="mt-5"><Notice tone="success">Your idea was sent to the review queue. We’ll let you know when it’s published.</Notice></div>}
      {query.isLoading && <Loading />}
      {query.isError && <div className="mt-6"><Notice>Couldn’t load your ideas.</Notice></div>}
      {remove.isError && <div className="mt-5"><Notice>{remove.error instanceof Error ? remove.error.message : "The idea could not be withdrawn."}</Notice></div>}
      {query.data?.length === 0 && <div className="mt-7 border border-dashed border-line bg-surface p-10 text-center"><p className="font-bold">You haven’t submitted an idea yet.</p><Link className="mt-3 inline-block font-bold text-accent" to="/ideas/new">Share the first one →</Link></div>}
      <div className="mt-7 space-y-4">
        {query.data?.map((idea) => (
          <article className="border border-line bg-surface p-5 sm:p-6" key={idea._id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><span className="eyebrow">{idea.category}</span><h2 className="mt-1 text-xl font-extrabold">{idea.title}</h2></div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${idea.status === "approved" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : idea.status === "rejected" ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" : idea.status === "archived" ? "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100" : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"}`}>{statusLabels[idea.status]}</span>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted">{idea.description}</p>
            {idea.rejectionReason && <div className="mt-4"><Notice><strong>Reviewer feedback:</strong> {idea.rejectionReason}</Notice></div>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <span className="text-xs text-muted">{idea.voteCount} votes · {idea.commentCount} comments · updated {new Date(idea.createdAt).toLocaleDateString()}</span>
              <div className="flex gap-2">
                {idea.status !== "archived" && <Link className="btn btn-ghost px-3 py-2" to={`/ideas/${idea._id}/edit`}>Edit & resubmit</Link>}
                <button className="btn btn-danger px-3 py-2" disabled={remove.isPending || idea.status === "archived"} onClick={() => {
                  if (window.confirm(`Withdraw “${idea.title}”?`)) remove.mutate(idea._id);
                }}>Withdraw</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
