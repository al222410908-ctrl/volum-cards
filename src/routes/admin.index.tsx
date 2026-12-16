import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Gift, Plus } from "lucide-react";

import {
  AttributionBars,
  GoogleProfileCard,
  Metric,
  PageHead,
} from "@/components/volum/admin-bits";
import { useNow } from "@/hooks/use-now";
import { ago, customerById, useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Resumen — Panel Stamply" },
      {
        name: "description",
        content: "Pases activos, sellos validados, premios canjeados y retorno de clientes.",
      },
      { property: "og:title", content: "Resumen — Panel Stamply" },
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
  const { rules, balances = {}, txns = [], txCounts, analytics, preset } = useVolum();
  const now = useNow(15_000);
  const startOfDay = new Date().setHours(0, 0, 0, 0);
  const activePasses = Object.keys(balances).length;
  const totalStamps = Math.max(
    txCounts?.stamps ?? 0,
    txns.filter((t) => t.kind === "stamp").length,
  );
  const todayStamps = txns.filter((t) => t.kind === "stamp" && t.at >= startOfDay).length;
  const redeemedFromBalances = Object.values(balances).reduce(
    (acc, b) => acc + (b.redeemed || 0),
    0,
  );
  const totalRedeems = Math.max(
    txCounts?.redeems ?? 0,
    redeemedFromBalances,
    txns.filter((t) => t.kind === "redeem").length,
  );
  const returningCount = Object.values(balances).filter(
    (b) => b.stamps >= 2 || b.redeemed >= 1,
  ).length;
  const returnPct = activePasses > 0 ? Math.round((returningCount / activePasses) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        kicker={`${preset?.category || "Comercio Local"} · ${rules?.venue || "Mi Negocio"}`}
        title="Resumen"
        aside={<span className="label-mono">Actualizado {now ? "en vivo" : "—"}</span>}
      />

      <section className="grid grid-cols-2 gap-y-8 py-8 lg:grid-cols-4">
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
          {txns.length === 0 ? (
            <p className="mt-6 text-center text-xs text-muted-foreground">
              Aún no hay movimientos registrados. Escanea o sella tu primer cliente en el POS.
            </p>
          ) : (
            <ol className="mt-3 divide-y divide-hairline">
              {txns.slice(0, 6).map((t) => (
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
                      {t.kind === "stamp" ? "+1 sello validado" : "Premio canjeado"} · {t.source}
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
