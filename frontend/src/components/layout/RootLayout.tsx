import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useState } from 'react';
import { useCurrentUser, useLogout } from '../../features/auth/hooks';
import { ThemeToggle } from '../ui/ThemeToggle';

export function RootLayout() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');
  const avatarUrl = getAvatarUrl(user?.avatarUrl ?? '');
  const avatarFailed = Boolean(avatarUrl && failedAvatarUrl === avatarUrl);
  const nameParts = (user?.fullName.trim() || user?.username || '')
    .split(/\s+/)
    .filter(Boolean);
  const initials = nameParts
    .slice(0, 2)
    .map((part) => Array.from(part)[0] ?? '')
    .join('')
    .toUpperCase();

  async function handleLogout() {
    setLogoutError('');
    try {
      await logout.mutateAsync();
      navigate('/');
    } catch {
      setLogoutError('Could not log out. Please try again.');
    }
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-page/95 backdrop-blur">
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-5">
          <div className="flex flex-row gap-8">
            <Link
              className="flex shrink-0 items-center"
              to="/"
              aria-label="IdeaHub home"
            >
              <img
                className="brand-logo h-8 w-auto"
                src="/IdeaHub_FullLogo.png"
                alt="IdeaHub"
              />
            </Link>
            {user && (
              <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
                {user && (
                  <NavLink className="hover:text-accent" to="/ideas">
                    Explore ideas
                  </NavLink>
                )}
                {user.role === 'member' && (
                  <NavLink className="hover:text-accent" to="/my-ideas">
                    My ideas
                  </NavLink>
                )}
                {user.role === 'admin' && (
                  <NavLink className="hover:text-accent" to="/admin">
                    Admin
                  </NavLink>
                )}
              </nav>
            )}
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {user.role === 'member' && (
                  <Link
                    className="btn btn-primary hidden px-3 py-2 sm:inline-flex"
                    to="/ideas/new"
                  >
                    + Propose idea
                  </Link>
                )}
                <Link
                  className="btn btn-ghost hidden gap-2 border-0 px-3 py-2 sm:inline-flex"
                  to="/profile"
                  aria-label={`Profile for ${user.fullName}`}
                >
                  <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-action text-[11px] font-bold text-white">
                    {avatarUrl && !avatarFailed ? (
                      <img
                        className="size-full object-cover"
                        src={avatarUrl}
                        alt=""
                        onError={() => setFailedAvatarUrl(avatarUrl)}
                      />
                    ) : (
                      initials
                    )}
                  </span>
                  <span>{user.fullName}</span>
                </Link>
                <button
                  className="btn btn-ghost border-0 px-3 py-2"
                  disabled={logout.isPending}
                  onClick={() => void handleLogout()}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-ghost border-0 px-3 py-2" to="/login">
                  Log in
                </Link>
                <Link className="btn btn-primary px-3 py-2" to="/signup">
                  Join
                </Link>
              </>
            )}
            <ThemeToggle />
          </div>
        </div>
        {user && (
          <div className="flex justify-center gap-6 border-t border-line py-2 text-s font-semibold md:hidden">
            {user.role === 'member' && (
              <NavLink to="/my-ideas">My ideas</NavLink>
            )}
            {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
            <NavLink to="/profile">Profile</NavLink>
            {user.role === 'member' && (
              <NavLink to="/ideas/new">+ Propose</NavLink>
            )}
          </div>
        )}
      </header>
      {logoutError && (
        <p
          className="wrap py-2 text-right text-xs font-semibold text-red-700 dark:text-red-300"
          role="alert"
        >
          {logoutError}
        </p>
      )}
      <main className="min-h-[calc(100vh-12rem)]">
        <Outlet />
      </main>
      <footer className="mt-16 border-t border-line">
        <div className="wrap flex flex-col gap-2 py-7 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-3">
            <img
              className="brand-logo h-7 w-auto"
              src="/IdeaHub_FullLogo.png"
              alt="IdeaHub"
            />
            <span className="text-muted">— Ideas grow here.</span>
          </span>
          <span>A community space for good ideas.</span>
          <span className="gap-1 flex flex-col">
            <span className="flex gap-1 align-middle justify-center content-center">
              Made by{' '}
              <Link className="underline" to="https://github.com/fenzdev">
                FenzDev
              </Link>
              <br />
            </span>
            <span className="flex gap-1 align-middle justify-center content-center">
              wta7ya{' '}
              <Link className="underline" to="https://cscclub.net/">
                {' '}
                CSCC !!!!{' '}
              </Link>
              <img
                className="w-6"
                src="https://cscclub.net/_next/image?url=%2F_next%2Fstatic%2Fimmutable%2Fmedia%2Fcscc-mark-blue-white-trim.0rqsfwqvxg_fy.png&w=1920&q=75"
              />
            </span>
          </span>
        </div>
      </footer>
    </div>
  );
}

function getAvatarUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
