import { Link } from "@tanstack/react-router";
import { LogIn } from "lucide-react";

import { useVolum } from "@/lib/store";
import { ThemeToggle } from "@/lib/theme";
import { BizSwitcher } from "./BizSwitcher";
import { Wordmark } from "./Logo";

const LINKS = [
  { to: "/card", label: "Tarjeta" },
  { to: "/pos", label: "POS" },
  { to: "/admin", label: "Admin" },
] as const;

export function TopBar() {
  const { user } = useVolum();

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link to="/" aria-label="Inicio VolumCards">
          <Wordmark />
        </Link>
        <nav className="ml-2 hidden items-center gap-1 sm:flex">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "!text-foreground bg-graphite" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <Link
              to="/admin"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-hairline bg-card text-xs font-medium text-foreground hover:bg-accent transition-colors"
            >
              <span className="inline-flex size-2 rounded-full bg-emerald-500" />
              <span className="truncate max-w-[120px]">{user.venueName || user.name}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-foreground hover:bg-accent transition-all"
            >
              <LogIn className="size-3.5 text-brand" />
              <span>Acceso Comercios</span>
            </Link>
          )}
          <ThemeToggle />
          <BizSwitcher />
        </div>
      </div>
      <nav className="flex items-center gap-1 border-t border-hairline px-3 py-1.5 sm:hidden">
        {LINKS.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className="flex-1 rounded-md py-1.5 text-center text-xs text-muted-foreground"
            activeProps={{ className: "!text-foreground bg-graphite" }}
          >
            {l.label}
          </Link>
        ))}
        <Link
          to="/login"
          className="flex-1 rounded-md py-1.5 text-center text-xs text-brand font-medium"
        >
          {user ? "Mi Panel" : "Entrar"}
        </Link>
      </nav>
    </header>
  );
}
