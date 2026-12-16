import { createFileRoute } from "@tanstack/react-router";
import {
  Check,
  CreditCard,
  Crown,
  ExternalLink,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/volum/admin-bits";
import {
  BILLING_PROVIDERS,
  PLANS,
  PLAN_ORDER,
  formatMxn,
  startSubscriptionCheckout,
  type BillingInterval,
  type BillingProviderId,
  type PlanId,
} from "@/lib/billing";
import { useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/plan")({
  validateSearch: (search: Record<string, unknown>) => ({
    checkout: typeof search.checkout === "string" ? search.checkout : undefined,
    plan: typeof search.plan === "string" ? (search.plan as PlanId) : undefined,
    interval: search.interval === "annual" ? ("annual" as const) : ("monthly" as const),
  }),
  head: () => ({
    meta: [
      { title: "Planes y Facturación — Panel Volum Stamply" },
      {
        name: "description",
        content: "Administra tu suscripción Volum Stamply, prueba gratuita y pasarela de pago.",
      },
    ],
  }),
  component: AdminPlanPage,
});

function AdminPlanPage() {
  const { checkout, plan: returnedPlan, interval: returnedInterval } = Route.useSearch();
  const {
    bizId,
    user,
    balances = {},
    subscription,
    plan: activePlan,
    trialDaysLeft,
    updateSubscription,
  } = useVolum();

  const [interval, setInterval] = useState<BillingInterval>(subscription.interval || "monthly");
  const [provider, setProvider] = useState<BillingProviderId>(subscription.provider || "stripe");
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);

  useEffect(() => {
    if (checkout === "success" && returnedPlan && PLANS[returnedPlan]) {
      const now = Date.now();
      const days = returnedInterval === "annual" ? 365 : 30;
      updateSubscription({
        planId: returnedPlan,
        interval: returnedInterval,
        status: "active",
        provider,
        currentPeriodEnd: now + days * 86_400_000,
      });
      toast.success(`¡Plan ${PLANS[returnedPlan].name} activado!`, {
        description: "Tu suscripción quedó confirmada.",
      });
    } else if (checkout === "canceled") {
      toast.info("Pago cancelado", { description: "No se realizó ningún cargo." });
    }
  }, [checkout, returnedPlan, returnedInterval, provider, updateSubscription]);

  const activePassesCount = Object.keys(balances).length;

  const handleSelectPlan = async (planId: PlanId) => {
    setLoadingPlan(planId);
    try {
      const res = await startSubscriptionCheckout({
        bizId,
        planId,
        interval,
        provider,
        email: user?.email,
      });

      if (!res.ok) {
        toast.error(res.error || "No se pudo iniciar el checkout");
        return;
      }

      if (res.mode === "live_redirect" && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }

      if (res.subscription) {
        updateSubscription(res.subscription);
        toast.success(`Plan ${PLANS[planId].name} activado`, {
          description:
            planId === "free"
              ? "Cambiado al plan Piloto Gratis."
              : `Activado vía ${BILLING_PROVIDERS.find((p) => p.id === provider)?.name} (modo prueba listo para conectar llaves en .env).`,
        });
      }
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <PageHead
        kicker="Suscripción y pasarela intercambiable"
        title="Planes y Facturación"
        aside={
          <div className="inline-flex items-center rounded-xl border border-hairline bg-obsidian p-1 text-xs font-mono">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={cn(
                "rounded-lg px-3 py-1.5 transition-colors",
                interval === "monthly"
                  ? "bg-brand text-brand-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Mensual
            </button>
            <button
              type="button"
              onClick={() => setInterval("annual")}
              className={cn(
                "rounded-lg px-3 py-1.5 transition-colors flex items-center gap-1.5",
                interval === "annual"
                  ? "bg-brand text-brand-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>Anual</span>
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-500">
                2 meses gratis
              </span>
            </button>
          </div>
        }
      />

      {/* Estado actual de la suscripción */}
      <section className="surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="grid size-11 place-items-center rounded-xl bg-brand/15 border border-brand/30 text-brand">
            <Crown className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base text-foreground">{activePlan.name}</span>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-emerald-500 uppercase">
                {subscription.status === "trialing"
                  ? `Prueba gratis · ${trialDaysLeft} días restantes`
                  : "Activo"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Pases activos:{" "}
              <span className="num font-semibold text-foreground">{activePassesCount}</span> /{" "}
              {activePlan.maxPasses === null ? "Ilimitados" : activePlan.maxPasses} · Hasta{" "}
              {activePlan.maxStaff} cajeros · {activePlan.maxBranches} sucursal(es)
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="label-mono">Pasarela activa</div>
          <div className="text-xs font-semibold text-foreground mt-0.5">
            {BILLING_PROVIDERS.find((p) => p.id === provider)?.name}
          </div>
        </div>
      </section>

      {/* Tarjetas de planes */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((id) => {
          const p = PLANS[id];
          const isCurrent = activePlan.id === p.id && subscription.status !== "trialing";
          const price = interval === "annual" ? p.priceAnnualMxn : p.priceMonthlyMxn;
          const periodLabel = interval === "annual" ? "/año" : "/mes";

          return (
            <div
              key={p.id}
              className={cn(
                "surface relative flex flex-col rounded-2xl p-5 transition-all",
                p.highlighted && "border-brand/60 ring-1 ring-brand/30",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-base text-foreground">{p.name}</h2>
                {p.badge && (
                  <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-mono font-semibold text-brand">
                    {p.badge}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground min-h-[32px]">{p.tagline}</p>

              <div className="mt-4 pb-4 border-b border-hairline">
                <div className="flex items-baseline gap-1">
                  <span className="num text-3xl font-bold text-foreground">
                    {price === 0 ? "$0" : formatMxn(price)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {price === 0 ? "MXN" : `MXN ${periodLabel}`}
                  </span>
                </div>
                {interval === "annual" && price > 0 && (
                  <span className="text-[11px] font-mono text-emerald-500">
                    Equivale a {formatMxn(Math.round(price / 12))}/mes
                  </span>
                )}
              </div>

              <ul className="mt-4 flex-1 space-y-2.5 text-xs text-muted-foreground">
                {p.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="size-3.5 shrink-0 text-brand mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <Button
                type="button"
                variant={p.highlighted ? "brand" : "hairline"}
                className="mt-6 w-full text-xs font-semibold"
                disabled={isCurrent || loadingPlan !== null}
                onClick={() => handleSelectPlan(p.id)}
              >
                {loadingPlan === p.id
                  ? "Conectando..."
                  : isCurrent
                    ? "Plan actual"
                    : p.id === "free"
                      ? "Usar Piloto Gratis"
                      : `Elegir ${p.name}`}
              </Button>
            </div>
          );
        })}
      </section>

      {/* Selector de Pasarela Intercambiable */}
      <section className="surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="size-4 text-brand" />
              <h3 className="font-bold text-sm text-foreground">
                Adaptador de Pasarela de Cobros (Intercambiable)
              </h3>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              El checkout pasa por{" "}
              <span className="font-mono text-foreground">/api/billing/checkout</span>. Cambia de
              proveedor en cualquier momento solo con variables de entorno.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-obsidian px-3 py-1 text-[10.5px] font-mono text-muted-foreground">
            <ShieldCheck className="size-3.5 text-emerald-500" /> Sin vendor lock-in
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {BILLING_PROVIDERS.map((opt) => {
            const active = provider === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setProvider(opt.id)}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all",
                  active
                    ? "border-brand bg-brand/10"
                    : "border-hairline bg-obsidian/60 hover:border-foreground/30",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <CreditCard className="size-4 text-brand" />
                    {opt.name}
                  </span>
                  {opt.recommended && (
                    <span className="rounded bg-brand/20 px-2 py-0.5 text-[10px] font-mono font-semibold text-brand">
                      Recomendada
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-foreground/85">{opt.methods}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{opt.commissionNote}</p>
                <div className="mt-2 font-mono text-[10px] text-muted-foreground">
                  Env: {opt.envKeys.join(", ")}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Extra Cashflow: Kit Físico de Mostrador */}
      <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-amber-600 dark:text-amber-300">
            <Sparkles className="size-3.5" /> Complemento físico opcional
          </div>
          <h3 className="font-bold text-base text-foreground">
            Kit Físico de Mostrador (Acrílico QR + 2 Stickers NFC) — $590 MXN pago único
          </h3>
          <p className="text-xs text-muted-foreground">
            Incluye diseño personalizado con el logo de tu negocio, programación NFC con atribución{" "}
            <span className="font-mono">?src=nfc</span> y acompañamiento de arranque en 15 minutos.
          </p>
        </div>
        <Button asChild variant="brand" size="sm">
          <a
            href={`https://wa.me/528112345678?text=${encodeURIComponent(
              `Hola equipo Volum Stamply, quiero solicitar el Kit Físico de Mostrador QR+NFC para mi negocio (${bizId}).`,
            )}`}
            target="_blank"
            rel="noreferrer"
          >
            Solicitar por WhatsApp <ExternalLink className="size-3.5" />
          </a>
        </Button>
      </section>
    </div>
  );
}
