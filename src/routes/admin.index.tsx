import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Gift, Plus } from "lucide-react";

import { AttributionBars, GoogleProfileCard, Metric, PageHead } from "@/components/volum/admin-bits";
import { useNow } from "@/hooks/use-now";
import { ago, customerById, useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Resumen — Panel VolumCards" },
      { name: "description", content: "Pases activos, sellos validados, premios canjeados y retorno de clientes." },
      { property: "og:title", content: "Resumen — Panel VolumCards" },
      { property: "og:description", content: "El pulso de tu programa de lealtad en una sola vista." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const { rules, txns = [], preset } = useVolum();
  const now = useNow(15_000);
  const live = (txns || []).filter((t) => !t.id.startsWith("seed"));
  const liveStamps = live.filter((t) => t.kind === "stamp").length;
  const liveRedeems = live.filter((t) => t.kind === "redeem").length;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        kicker={`${preset?.category || "Comercio Local"} · ${rules?.venue || "Mi Negocio"}`}
        title="Resumen"
        aside={<span className="label-mono">Actualizado {now ? "en vivo" : "—"}</span>}
      />

      <section className="grid grid-cols-2 gap-y-8 py-8 lg:grid-cols-4">
        <Metric value="482" delta="+18%" label="Pases activos" />
        <Metric value={(1420 + liveStamps).toLocaleString("es-MX")} delta={`${84 + liveStamps} hoy`} label="Sellos validados" />
        <Metric value={String(94 + liveRedeems)} delta="+9" label="Premios canjeados" />
        <Metric value="74.8%" delta="< 6 días" tone="flat" label="Retorno de clientes" />
      </section>

      <section className="grid gap-3 lg:grid-cols-[1fr_1fr_1.1fr]">
        <AttributionBars />
        <GoogleProfileCard placeId={rules?.placeId || ""} venue={rules?.venue || "Mi Negocio"} />
        <div className="surface rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="label-mono">Actividad reciente</span>
            <Link to="/admin/pases" className="label-mono flex items-center gap-1 hover:text-foreground">
              Pases <ArrowRight className="size-3" />
            </Link>
          </div>
          <ol className="mt-3 divide-y divide-hairline">
            {(txns || []).slice(0, 6).map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded",
                    t.kind === "stamp" ? "bg-stamp/15 text-stamp" : "bg-brand/15 text-brand",
                  )}
                >
                  {t.kind === "stamp" ? <Plus className="size-3.5" /> : <Gift className="size-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{customerById(t.customerId)?.name ?? t.customerId}</div>
                  <div className="label-mono !text-[10px]">
                    {t.kind === "stamp" ? "+1 sello validado" : "Premio canjeado"} · {t.source}
                  </div>
                </div>
                <time className="label-mono shrink-0 !text-[10px]">{ago(t.at, now)}</time>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
