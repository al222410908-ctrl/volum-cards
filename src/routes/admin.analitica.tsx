import { createFileRoute } from "@tanstack/react-router";

import { AttributionBars, GoogleProfileCard, PageHead } from "@/components/volum/admin-bits";
import { useVolum } from "@/lib/store";

export const Route = createFileRoute("/admin/analitica")({
  head: () => ({
    meta: [
      { title: "Analítica — Panel VolumCards" },
      { name: "description", content: "Atribución de tráfico GA4, retorno por semana y reseñas de Google." },
      { property: "og:title", content: "Analítica — Panel VolumCards" },
      { property: "og:description", content: "De dónde llegan tus clientes y cuántos regresan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Analytics,
});

const WEEK = [
  { d: "Lun", v: 142 },
  { d: "Mar", v: 168 },
  { d: "Mié", v: 155 },
  { d: "Jue", v: 201 },
  { d: "Vie", v: 264 },
  { d: "Sáb", v: 312 },
  { d: "Dom", v: 178 },
];

const COHORT = [
  { k: "< 6 días", v: 74.8 },
  { k: "7–14 días", v: 14.6 },
  { k: "15–30 días", v: 7.1 },
  { k: "> 30 días", v: 3.5 },
];

function Analytics() {
  const { rules } = useVolum();
  const max = Math.max(...WEEK.map((w) => w.v));
  const venue = rules?.venue || "Mi Negocio";
  return (
    <div className="mx-auto max-w-6xl">
      <PageHead kicker={`${venue} · últimos 7 días`} title="Analítica" />

      <section className="mt-6 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="surface rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="label-mono">Sellos por día</span>
            <span className="num text-sm">{WEEK.reduce((a, w) => a + w.v, 0).toLocaleString("es-MX")}</span>
          </div>
          <div className="mt-6 flex h-48 items-end gap-2">
            {WEEK.map((w) => (
              <div key={w.d} className="flex flex-1 flex-col items-center gap-2">
                <span className="num text-[10px] text-muted-foreground">{w.v}</span>
                <div
                  className={w.v === max ? "w-full rounded-t-sm bg-brand" : "w-full rounded-t-sm bg-graphite-2"}
                  style={{ height: `${(w.v / max) * 100}%` }}
                />
                <span className="label-mono">{w.d}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="surface rounded-2xl p-5">
          <span className="label-mono">Tiempo de regreso</span>
          <ul className="mt-4 grid gap-4">
            {COHORT.map((c, i) => (
              <li key={c.k}>
                <div className="flex justify-between text-sm">
                  <span>{c.k}</span>
                  <span className="num">{c.v}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-obsidian">
                  <div className={i === 0 ? "h-full bg-stamp" : "h-full bg-chart-3"} style={{ width: `${c.v}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <AttributionBars />
        <GoogleProfileCard placeId={rules?.placeId || ""} venue={rules?.venue || "Mi Negocio"} />
      </section>
    </div>
  );
}
