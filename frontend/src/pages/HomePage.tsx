import { Link, Navigate } from 'react-router';
import { useCurrentUser } from '../features/auth/hooks';
import idea from '/Idea.svg';
import { IdeasFeed } from '@/components/ui/IdeasFeed';

export function HomePage() {
  const { data: user, isLoading: authLoading } = useCurrentUser();

  if (user) return <Navigate to="/ideas" replace />;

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
                <img className="hero-reveal" src={idea} />
                <div className="hero-stats grid grid-cols-3 gap-3 border-t border-line pt-5 md:border-l md:border-t-0 md:pl-7">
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
      <IdeasFeed />
    </>
  );
}
