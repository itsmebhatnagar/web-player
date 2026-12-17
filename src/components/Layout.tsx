import { Heart, Home, Library, Search } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { PlayerBar } from "./PlayerBar";
import { Sidebar } from "./Sidebar";

export function Layout() {
  const { pathname } = useLocation();
  const hideChrome = pathname === "/login";

  if (hideChrome) return <Outlet />;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950">
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative min-w-0 flex-1 overflow-auto pb-16 md:pb-4">
          <Outlet />
        </main>
      </div>
      <PlayerBar />
      <nav className="grid grid-cols-4 border-t border-white/5 bg-ink-900 py-2 md:hidden">
        {[
          { to: "/", icon: Home, label: "Home" },
          { to: "/search", icon: Search, label: "Search" },
          { to: "/library", icon: Library, label: "Library" },
          { to: "/liked", icon: Heart, label: "Liked" },
        ].map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === "/"}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[11px] ${isActive ? "text-white" : "text-zinc-500"}`
            }
          >
            <n.icon className="h-5 w-5" />
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
