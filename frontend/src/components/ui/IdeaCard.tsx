import { Link } from "react-router";
import type { Idea } from "../../features/ideas/types";
import { ArrowBigUp, MessageSquare } from "lucide-react";

export function IdeaCard({ idea }: { idea: Idea }) {
  const author = typeof idea.userId === "string" ? "Community member" : idea.userId.fullName;
  return (
    <Link
      to={`/ideas/${idea._id}`}
      className="group block h-full rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      aria-label={`Open idea: ${idea.title}`}
    >
      <article className="relative flex h-full flex-col border border-line bg-surface p-5 transition-[transform,box-shadow,border-color] group-hover:-translate-y-0.5 group-hover:border-accent-bright group-hover:shadow-[5px_5px_0_var(--accent-bright)] group-focus-visible:-translate-y-0.5 group-focus-visible:border-accent-bright group-focus-visible:shadow-[5px_5px_0_var(--accent-bright)] sm:p-6">
        {idea.isFeatured && (
          <span className="absolute right-4 top-4 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Featured
          </span>
        )}
        <div className="mb-4 flex items-center gap-2">
          <span className="eyebrow">{idea.category}</span>
          <span className="text-line">/</span>
          <span className="text-xs text-muted">
            {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(idea.publishedAt ?? idea.createdAt))}
          </span>
        </div>
        <h2 className="mb-2 pr-16 text-xl font-extrabold leading-tight decoration-accent decoration-2 underline-offset-4 group-hover:underline group-focus-visible:underline">
          {idea.title}
        </h2>
        <p className="mb-6 line-clamp-3 text-sm leading-6 text-muted">{idea.description}</p>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
          <span>by <span className="font-bold text-ink">{author}</span></span>
          <span className="flex gap-3 font-semibold">
            <span className={idea.votedByMe ? "text-accent" : undefined}>
              <ArrowBigUp className="inline size-4"/> {idea.voteCount}
              {idea.votedByMe && <span className="ml-1">Voted</span>}
            </span>
            <span><MessageSquare className="inline size-4"/> {idea.commentCount}</span>
          </span>
        </div>
      </article>
    </Link>
  );
}
