import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { BarChart3, CreditCard, Home, ScanLine, SlidersHorizontal, type LucideIcon } from "lucide-react";

import { BizSwitcher } from "@/components/volum/BizSwitcher";
import { Wordmark } from "@/components/volum/Logo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel de administración — VolumCards" },
      { name: "description", content: "Métricas, clientes, pases y reglas de tu programa de lealtad." },
      { property: "og:title", content: "Panel de administración — VolumCards" },
      { property: "og:description", content: "Controla pases activos, sellos, canjes y reseñas de Google." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminLayout,
});

type NavItem = { to: "/admin" | "/admin/pases" | "/admin/analitica" | "/admin/reglas"; label: string; icon: LucideIcon };

const NAV: NavItem[] = [
  { to: "/admin", label: "Inicio", icon: Home },
  { to: "/admin/pases", label: "Pases", icon: CreditCard },
  { to: "/admin/analitica", label: "Analítica", icon: BarChart3 },
  { to: "/admin/reglas", label: "Reglas", icon: SlidersHorizontal },
];

function AdminLayout() {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-hairline bg-sidebar md:flex">
        <div className="flex h-16 items-center px-5">
          <Link to="/">
            <Wordmark />
          </Link>
        </div>
        <div className="px-3">
          <span className="label-mono px-2">Comercio activo</span>
          <BizSwitcher full className="mt-2" />
        </div>
        <nav className="mt-6 grid gap-0.5 px-3">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
              activeProps={{ className: "!bg-sidebar-accent !text-foreground rim" }}
            >
              <n.icon className="size-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto p-3">
          <Link
            to="/pos"
            className="press flex items-center justify-between rounded-lg bg-brand px-3 py-2.5 text-sm font-semibold text-brand-foreground"
          >
            Abrir escáner <ScanLine className="size-4" />
          </Link>
          <div className="label-mono mt-3 px-1">Plan Pro · 1 sucursal</div>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-hairline bg-background/90 px-4 backdrop-blur-md md:hidden">
        <Link to="/">
          <Wordmark />
        </Link>
        <BizSwitcher />
      </header>

      <main className="min-w-0 px-4 pb-32 pt-6 md:px-8 md:pb-12 md:pt-8">
        <Outlet />
      </main>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
        aria-label="Navegación inferior"
      >
        <div className="relative grid h-16 grid-cols-5 items-center">
          <BottomLink item={NAV[0]!} />
          <BottomLink item={NAV[1]!} />
          <div className="flex justify-center">
            <Link
              to="/pos"
              aria-label="Escáner"
              className="press -mt-8 grid size-16 place-items-center rounded-2xl bg-brand text-brand-foreground ring-4 ring-background"
            >
              <ScanLine className="size-7" />
            </Link>
          </div>
          <BottomLink item={NAV[2]!} />
          <BottomLink item={NAV[3]!} />
        </div>
      </nav>
    </div>
  );
}

function BottomLink({ item }: { item: NavItem }) {
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: true }}
      className={cn("flex flex-col items-center gap-1 text-muted-foreground")}
      activeProps={{ className: "!text-foreground" }}
    >
      <item.icon className="size-5" />
      <span className="font-mono text-[9.5px] uppercase tracking-wider">{item.label}</span>
    </Link>
  );
}
