import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Building2,
  CreditCard,
  Crown,
  Home,
  LogOut,
  Plus,
  Printer,
  ScanLine,
  SlidersHorizontal,
  Store,
  type LucideIcon,
} from "lucide-react";
import { useEffect } from "react";

import { Wordmark } from "@/components/volum/Logo";
import { useVolum } from "@/lib/store";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel de administración — Volum Stamply" },
      {
        name: "description",
        content: "Métricas, clientes, pases y reglas de tu programa de lealtad.",
      },
      { property: "og:title", content: "Panel de administración — Volum Stamply" },
      {
        property: "og:description",
        content: "Controla pases activos, sellos, canjes y reseñas de Google.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminLayout,
});

type NavItem = {
  to: any;
  search?: Record<string, unknown>;
  label: string;
  icon: LucideIcon;
};

const NAV: NavItem[] = [
  { to: "/admin", label: "Inicio", icon: Home },
  { to: "/admin/pases", label: "Pases", icon: CreditCard },
  { to: "/pos", label: "Terminal POS", icon: ScanLine },
  { to: "/admin/reglas", label: "Reglas y Negocio", icon: SlidersHorizontal },
  { to: "/admin/analitica", label: "Analítica", icon: BarChart3 },
  { to: "/admin/kit", label: "Kit Mostrador", icon: Printer },
  { to: "/admin/plan", label: "Plan y Cobros", icon: Crown },
];

function AdminLayout() {
  const {
    user,
    bizId,
    preset,
    logout,
    ready,
    plan,
    subscription,
    trialDaysLeft,
    branches,
    setBiz,
  } = useVolum();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && !user) {
      navigate({ to: "/login" });
    }
  }, [ready, user, navigate]);

  if (ready && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground font-mono text-sm">
        Redirigiendo a inicio de sesión...
      </div>
    );
  }

  const PresetIcon = preset?.icon || Store;

  return (
    <div className="min-h-screen md:grid md:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-hairline bg-sidebar md:flex">
        <div className="flex h-16 items-center px-5">
          <Link to="/">
            <Wordmark />
          </Link>
        </div>

        {/* Tenant Profile Badge */}
        <div className="px-3 space-y-2">
          <div className="rounded-xl border border-hairline bg-card p-3 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/10 border border-brand/20 text-brand">
                <PresetIcon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-foreground">
                  {preset?.venue || "Mi Negocio"}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  {preset?.category || "Comercio Local"}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-hairline flex items-center justify-between">
              <div className="min-w-0 pr-1">
                <div className="text-[11px] font-medium text-foreground truncate">
                  {user?.name || "Propietario"}
                </div>
                <div className="text-[9.5px] font-mono text-muted-foreground truncate">
                  {user?.email || "Cuenta Activa"}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate({ to: "/login" });
                  }}
                  title="Cerrar sesión"
                  className="p-1.5 rounded-lg border border-hairline hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                >
                  <LogOut className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-sucursal switcher (si tiene varias sucursales o plan Growth/Agency) */}
        {(branches.length > 1 || plan.hasMultiBranch) && (
          <div className="px-3 mt-2">
            <div className="rounded-xl border border-hairline bg-obsidian/60 p-2 space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <span className="label-mono !text-[9.5px] flex items-center gap-1">
                  <Building2 className="size-3 text-brand" /> Sucursales ({branches.length})
                </span>
                <Link
                  to="/admin/nuevo-negocio"
                  className="text-[10px] font-mono text-brand hover:underline inline-flex items-center gap-0.5"
                >
                  <Plus className="size-3" /> Nueva
                </Link>
              </div>
              {branches.length > 1 && (
                <select
                  aria-label="Cambiar sucursal"
                  value={bizId}
                  onChange={(e) => setBiz(e.target.value)}
                  className="h-8 w-full rounded-lg border border-hairline bg-card px-2 text-xs text-foreground outline-none focus:border-brand"
                >
                  {branches.map((br) => (
                    <option key={br.bizId} value={br.bizId}>
                      {br.venue}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        )}

        <nav className="mt-4 grid gap-0.5 px-3">
          {NAV.map((n) => (
            <Link
              key={`${n.to}-${n.label}`}
              to={n.to}
              search={n.search}
              activeOptions={{ exact: true, includeSearch: Boolean(n.search) }}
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
            to="/admin/plan"
            className="block rounded-xl border border-hairline bg-card p-2.5 hover:border-brand/50 transition-colors"
          >
            <div className="label-mono flex items-center justify-between text-[10px]">
              <span className="truncate font-semibold text-foreground">{plan.name}</span>
              <span className="text-emerald-500 font-semibold">● Activo</span>
            </div>
            <div className="mt-1 text-[10px] font-mono text-muted-foreground">
              {subscription.status === "trialing"
                ? `Prueba: ${trialDaysLeft} día(s) restantes`
                : plan.maxPasses === null
                  ? "Pases ilimitados"
                  : `Tope: ${plan.maxPasses} pases`}
            </div>
          </Link>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-hairline bg-background/90 px-4 backdrop-blur-md md:hidden">
        <Link to="/">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-hairline text-xs font-medium bg-sidebar">
            <PresetIcon className="size-3.5 text-brand" />
            <span className="truncate max-w-[120px]">{preset?.venue || "Mi Negocio"}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate({ to: "/login" });
            }}
            className="p-1.5 rounded-lg border border-hairline text-muted-foreground hover:text-destructive"
            title="Cerrar sesión"
          >
            <LogOut className="size-4" />
          </button>
        </div>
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
          <BottomLink item={NAV[0]!} shortLabel="Inicio" />
          <BottomLink item={NAV[1]!} shortLabel="Pases" />
          <div className="flex justify-center">
            <Link
              to="/pos"
              aria-label="Terminal POS"
              className="press -mt-8 grid size-16 place-items-center rounded-2xl bg-brand text-brand-foreground ring-4 ring-background shadow-lg"
            >
              <ScanLine className="size-7" />
            </Link>
          </div>
          <BottomLink item={NAV[3]!} shortLabel="Reglas" />
          <BottomLink item={NAV[5]!} shortLabel="Kit" />
        </div>
      </nav>
    </div>
  );
}

function BottomLink({ item, shortLabel }: { item: NavItem; shortLabel?: string }) {
  return (
    <Link
      to={item.to}
      search={item.search}
      activeOptions={{ exact: true, includeSearch: Boolean(item.search) }}
      className={cn("flex flex-col items-center gap-1 text-muted-foreground")}
      activeProps={{ className: "!text-foreground" }}
    >
      <item.icon className="size-5" />
      <span className="font-mono text-[9.5px] uppercase tracking-wider">
        {shortLabel || item.label}
      </span>
    </Link>
  );
}
