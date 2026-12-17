import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { IdeaCard } from '../components/ui/IdeaCard';
import { Loading } from '../components/ui/Loading';
import { Notice } from '../components/ui/Notice';
import { useCurrentUser } from '../features/auth/hooks';
import { getIdeas } from '../features/ideas/api';
import { ideaCategories } from '../features/ideas/types';
import idea from '../../public/Idea.svg';

export function FeedPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [page, setPage] = useState(1);
  const { data: user, isLoading: authLoading } = useCurrentUser();
  const feed = useQuery({
    queryKey: ['ideas', 'feed', query, category, sort, page],
    queryFn: () => getIdeas({ q: query, category, sort, page }),
  });

  return (
    <>
      {!authLoading && !user && (
        <section className="hero-section border-b border-line bg-surface">
          <div className="hero-layout wrap grid gap-8 py-12 md:grid-cols-[1.2fr_.8fr] md:items-end md:py-16">
            <div className="hero-copy">
              <p className="hero-reveal eyebrow mb-4">
                A better future starts with a thought
              </p>
              <h1 className="hero-reveal max-w-3xl font-display text-5xl font-black leading-[.98] tracking-tight sm:text-7xl">
                Ideas grow <span className="text-accent">here.</span>
              </h1>
              <p className="hero-reveal mt-5 max-w-xl text-base leading-7 text-muted">
                Pitch the things you wish existed. Find your people. Build a
                community that turns bright ideas into real things.
              </p>
              <Link
                className="hero-reveal hero-cta btn btn-primary mt-7"
                to="/signup"
              >
                Join the conversation <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="flex ">
              <div>
                <img className='hero-reveal' src={idea} />
                <div className='hero-stats grid grid-cols-3 gap-3 border-t border-line pt-5 md:border-l md:border-t-0 md:pl-7'>
                  <div className="hero-stat">
                    <p className="text-2xl font-black">1</p>
                    <p className="mt-1 text-xs text-muted">Share it</p>
                  </div>
                  <div className="hero-stat">
                    <p className="text-2xl font-black">2</p>
                    <p className="mt-1 text-xs text-muted">Find support</p>
                  </div>
                  <div className="hero-stat">
                    <p className="text-2xl font-black">3</p>
                    <p className="mt-1 text-xs text-muted">Make it real</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
      <section className="wrap py-10 sm:py-14">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow mb-2">The community board</p>
            <h2 className="text-3xl font-black tracking-tight">
              Explore ideas
            </h2>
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
        {feed.isError && (
          <Notice>Couldn’t load ideas. Please try again.</Notice>
        )}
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
    </>
  );
}
