import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { useState } from "react";
import { useCurrentUser, useLogout } from "../../features/auth/hooks";
import { ThemeToggle } from "../ui/ThemeToggle";

export function RootLayout() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout.mutateAsync();
      navigate("/");
    } catch {
      setLogoutError("Could not log out. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-page/95 backdrop-blur">
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-5">
          <Link className="flex shrink-0 items-center" to="/" aria-label="IdeaHub home">
            <img className="brand-logo h-8 w-auto" src="/IdeaHub_FullLogo.png" alt="IdeaHub" />
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
            <NavLink className={({ isActive }) => isActive ? "text-accent" : "hover:text-accent"} to="/">Explore</NavLink>
            {user?.role === "member" && <NavLink className="hover:text-accent" to="/my-ideas">My ideas</NavLink>}
            {user?.role === "admin" && <NavLink className="hover:text-accent" to="/admin">Admin</NavLink>}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <>
                {user.role === "member" && <Link className="btn btn-primary hidden px-3 py-2 sm:inline-flex" to="/ideas/new">+ Propose idea</Link>}
                <Link className="hidden text-sm font-bold hover:text-accent sm:block" to="/profile">{user.fullName}</Link>
                <button className="btn btn-ghost px-3 py-2" disabled={logout.isPending} onClick={() => void handleLogout()}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-ghost px-3 py-2" to="/login">Log in</Link>
                <Link className="btn btn-primary px-3 py-2" to="/signup">Join</Link>
              </>
            )}
          </div>
        </div>
        <div className="flex justify-center gap-5 border-t border-line py-2 text-xs font-semibold md:hidden">
          <NavLink to="/">Explore</NavLink>
          {user?.role === "member" && <NavLink to="/my-ideas">My ideas</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
          {user && <NavLink to="/profile">Profile</NavLink>}
          {user?.role === "member" && <NavLink to="/ideas/new">+ Propose</NavLink>}
        </div>
      </header>
      {logoutError && <p className="wrap py-2 text-right text-xs font-semibold text-red-700 dark:text-red-300" role="alert">{logoutError}</p>}
      <main className="min-h-[calc(100vh-12rem)]">
        <Outlet />
      </main>
      <footer className="mt-16 border-t border-line">
        <div className="wrap flex flex-col gap-2 py-7 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-3">
            <img className="brand-logo h-7 w-auto" src="/IdeaHub_FullLogo.png" alt="IdeaHub" />
            <span className="text-muted">— Ideas grow here.</span>
          </span>
          <span>A community space for good ideas.</span>
        </div>
      </footer>
    </div>
  );
}
