import { getIdeas } from '@/features/ideas/api';
import { ideaCategories } from '@/features/ideas/types';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Loading } from './Loading';
import { Notice } from './Notice';
import { IdeaCard } from './IdeaCard';
import { useCurrentUser } from '@/features/auth/hooks';

export function IdeasFeed({}) {
  const { data: user } = useCurrentUser();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [page, setPage] = useState(1);

  const feed = useQuery({
    queryKey: ['ideas', 'feed', query, category, sort, page, user?.id],
    queryFn: () => getIdeas({ q: query, category, sort, page }),
  });

  return (
    <section className="wrap py-10 sm:py-14">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-2">The community board</p>
          <h2 className="text-3xl font-black tracking-tight">Explore ideas</h2>
        </div>
        <p className="text-sm text-muted">
          {feed.data
            ? `${feed.data.total} published ${feed.data.total === 1 ? 'idea' : 'ideas'}`
            : 'Discover what’s possible'}
        </p>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label className="sr-only" htmlFor="idea-search">
          Search ideas
        </label>
        <input
          id="idea-search"
          className="field"
          placeholder="Search ideas…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
        />
        <label className="sr-only" htmlFor="idea-category">
          Filter by category
        </label>
        <select
          id="idea-category"
          className="field sm:w-48"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {ideaCategories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="idea-sort">
          Sort ideas
        </label>
        <select
          id="idea-sort"
          className="field sm:w-40"
          value={sort}
          onChange={(event) => {
            setSort(event.target.value as 'recent' | 'popular');
            setPage(1);
          }}
        >
          <option value="recent">Most recent</option>
          <option value="popular">Most popular</option>
        </select>
      </div>
      {feed.isLoading && <Loading />}
      {feed.isError && <Notice>Couldn’t load ideas. Please try again.</Notice>}
      {feed.data && feed.data.items.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {feed.data.items.map((idea) => (
            <IdeaCard key={idea._id} idea={idea} />
          ))}
        </div>
      )}
      {feed.data && feed.data.pages > 1 && (
        <div className="mt-7 flex items-center justify-center gap-3">
          <button
            className="btn btn-ghost px-4 py-2"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            ← Previous
          </button>
          <span className="text-sm text-muted">
            Page {page} of {feed.data.pages}
          </span>
          <button
            className="btn btn-ghost px-4 py-2"
            disabled={page >= feed.data.pages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next →
          </button>
        </div>
      )}
      {feed.data && feed.data.items.length === 0 && (
        <div className="border border-dashed border-line bg-surface px-6 py-14 text-center">
          <p className="text-lg font-bold">No ideas found just yet.</p>
          <p className="mt-2 text-sm text-muted">
            Try another search or category—or be the first to share one.
          </p>
        </div>
      )}
    </section>
  );
}
