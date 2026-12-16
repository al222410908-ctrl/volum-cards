import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Circle, Gift, Plus, TrendingUp } from "lucide-react";

import {
  AttributionBars,
  GoogleProfileCard,
  Metric,
  PageHead,
} from "@/components/volum/admin-bits";
import { useNow } from "@/hooks/use-now";
import { formatMxn } from "@/lib/billing";
import { calculateRoiEstimate } from "@/lib/loyalty";
import { ago, customerById, useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Resumen — Panel Volum Stamply" },
      {
        name: "description",
        content: "Pases activos, sellos validados, premios canjeados y retorno de clientes.",
      },
      { property: "og:title", content: "Resumen — Panel Volum Stamply" },
      {
        property: "og:description",
        content: "El pulso de tu programa de lealtad en una sola vista.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const { rules, balances = {}, txns = [], txCounts, analytics, preset, plan } = useVolum();
  const now = useNow(15_000);
  const startOfDay = new Date().setHours(0, 0, 0, 0);
  const activePasses = Object.keys(balances).length;
  const validTxns = txns.filter((t) => !t.voided);
  const totalStamps = Math.max(
    txCounts?.stamps ?? 0,
    validTxns.filter((t) => t.kind === "stamp").length,
  );
  const todayStamps = validTxns.filter((t) => t.kind === "stamp" && t.at >= startOfDay).length;
  const redeemedFromBalances = Object.values(balances).reduce(
    (acc, b) => acc + (b.redeemed || 0),
    0,
  );
  const totalRedeems = Math.max(
    txCounts?.redeems ?? 0,
    redeemedFromBalances,
    validTxns.filter((t) => t.kind === "redeem").length,
  );
  const returningCount = Object.values(balances).filter(
    (b) => b.stamps >= 2 || b.redeemed >= 1,
  ).length;
  const returnPct = activePasses > 0 ? Math.round((returningCount / activePasses) * 100) : 0;

  // Cálculo de ROI real con ticket registrado o ticket promedio configurado
  const recordedTicketTotalMxn = validTxns.reduce((acc, t) => acc + (t.ticketAmount || 0), 0);
  const avgTicketMxn = rules?.avgTicketMxn ?? 110;
  const planCostMxn = plan.priceMonthlyMxn || 349;
  const roi = calculateRoiEstimate({
    stampsCount: totalStamps,
    recordedTicketTotalMxn,
    avgTicketMxn,
    planCostMxn,
  });

  // Checklist de activación rápida para negocios nuevos
  const stepLogoDone = Boolean(rules?.customLogoUrl || rules?.customColor);
  const stepPlaceDone = Boolean(rules?.placeId && !rules.placeId.startsWith("ChIJ-demo-"));
  const stepFirstStampDone = totalStamps > 0;
  const checklistAllDone = stepLogoDone && stepPlaceDone && stepFirstStampDone;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead
        kicker={`${preset?.category || "Comercio Local"} · ${rules?.venue || "Mi Negocio"}`}
        title="Resumen"
        aside={<span className="label-mono">Actualizado {now ? "en vivo" : "—"}</span>}
      />

      {/* Checklist de activación rápida (se oculta al completar los 3 pasos) */}
      {!checklistAllDone && (
        <section className="surface rounded-2xl p-5 border-brand/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="label-mono text-brand">Primeros pasos para lanzar hoy</span>
              <h2 className="text-base font-bold text-foreground mt-0.5">
                Activa tu programa de lealtad en 3 minutos
              </h2>
            </div>
            <span className="num text-xs font-mono text-muted-foreground">
              {[stepLogoDone, stepPlaceDone, stepFirstStampDone].filter(Boolean).length}/3 listos
            </span>
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            {[
              {
                done: stepLogoDone,
                title: "1. Personaliza tu tarjeta",
                desc: "Sube tu logo o clona el estilo desde una foto.",
                to: "/admin/reglas",
              },
              {
                done: stepPlaceDone,
                title: "2. Imprime Kit QR y Google Maps",
                desc: "Descarga tu cartel de mostrador y vincula reseñas.",
                to: "/admin/kit",
              },
              {
                done: stepFirstStampDone,
                title: "3. Registra tu primer sello",
                desc: "Prueba la Terminal POS escaneando tu celular.",
                to: "/pos",
              },
            ].map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="flex items-start gap-2.5 rounded-xl border border-hairline bg-obsidian/60 p-3 hover:border-brand/50 transition-colors"
              >
                {item.done ? (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-500 mt-0.5" />
                ) : (
                  <Circle className="size-4 shrink-0 text-muted-foreground mt-0.5" />
                )}
                <div className="min-w-0">
                  <div
                    className={cn(
                      "text-xs font-semibold",
                      item.done ? "line-through text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {item.title}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{item.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Tarjeta de Retorno de Inversión (ROI real en MXN) */}
      <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-emerald-500/20 text-emerald-500">
            <TrendingUp className="size-5" />
          </div>
          <div>
            <div className="label-mono text-emerald-600 dark:text-emerald-400">
              Ventas retenidas estimadas{" "}
              {recordedTicketTotalMxn > 0
                ? "(tickets reales)"
                : `(ticket prom. ${formatMxn(avgTicketMxn)})`}
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="num text-2xl font-bold text-foreground">
                {formatMxn(roi.estimatedRevenueMxn)} MXN
              </span>
              {roi.roiMultiple > 0 && (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-300">
                  ROI {roi.roiMultiple}x sobre tu plan
                </span>
              )}
            </div>
          </div>
        </div>
        <Link
          to="/admin/plan"
          className="text-xs font-mono text-foreground/80 hover:text-foreground underline underline-offset-4"
        >
          Ver mi plan ({plan.name}) →
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-y-8 py-4 lg:grid-cols-4">
        <Metric
          value={String(activePasses)}
          delta={activePasses > 0 ? "En nube" : "Cuenta nueva"}
          label="Pases activos"
        />
        <Metric
          value={totalStamps.toLocaleString("es-MX")}
          delta={`${todayStamps} hoy`}
          label="Sellos validados"
        />
        <Metric
          value={String(totalRedeems)}
          delta={totalRedeems > 0 ? "Entregados" : "Sin canjes aún"}
          label="Premios canjeados"
        />
        <Metric
          value={`${returnPct}%`}
          delta={`${returningCount} recurrentes`}
          tone="flat"
          label="Retorno de clientes"
        />
      </section>

      <section className="grid gap-3 lg:grid-cols-[1fr_1fr_1.1fr]">
        <AttributionBars attribution={analytics?.attribution} />
        <GoogleProfileCard
          placeId={rules?.placeId || ""}
          venue={rules?.venue || "Mi Negocio"}
          reviewClicks={analytics?.reviewClicks ?? 0}
        />
        <div className="surface rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="label-mono">Actividad reciente</span>
            <Link
              to="/admin/pases"
              className="label-mono flex items-center gap-1 hover:text-foreground"
            >
              Pases <ArrowRight className="size-3" />
            </Link>
          </div>
          {validTxns.length === 0 ? (
            <p className="mt-6 text-center text-xs text-muted-foreground">
              Aún no hay movimientos registrados. Escanea o sella tu primer cliente en el POS.
            </p>
          ) : (
            <ol className="mt-3 divide-y divide-hairline">
              {validTxns.slice(0, 6).map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <span
                    className={cn(
                      "grid size-6 place-items-center rounded",
                      t.kind === "stamp" ? "bg-stamp/15 text-stamp" : "bg-brand/15 text-brand",
                    )}
                  >
                    {t.kind === "stamp" ? (
                      <Plus className="size-3.5" />
                    ) : (
                      <Gift className="size-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">
                      {customerById(t.customerId)?.name ?? t.customerId}
                    </div>
                    <div className="label-mono !text-[10px]">
                      {t.kind === "stamp"
                        ? `+${t.count ?? 1} sello${(t.count ?? 1) > 1 ? "s" : ""} validado`
                        : "Premio canjeado"}{" "}
                      · {t.stampedBy || t.source}
                    </div>
                  </div>
                  <time className="label-mono shrink-0 !text-[10px]">{ago(t.at, now)}</time>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
