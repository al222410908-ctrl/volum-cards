import { createFileRoute } from "@tanstack/react-router";

import { AttributionBars, GoogleProfileCard, PageHead } from "@/components/volum/admin-bits";
import { useVolum } from "@/lib/store";

export const Route = createFileRoute("/admin/analitica")({
  head: () => ({
    meta: [
      { title: "Analítica — Panel Volum Stamply" },
      {
        name: "description",
        content: "Atribución de tráfico GA4, retorno por semana y reseñas de Google.",
      },
      { property: "og:title", content: "Analítica — Panel Volum Stamply" },
      { property: "og:description", content: "De dónde llegan tus clientes y cuántos regresan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Analytics,
});

const DAY_LABELS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function Analytics() {
  const { rules, txns = [], balances = {}, analytics } = useVolum();
  const venue = rules?.venue || "Mi Negocio";

  const countsByDay = new Array(7).fill(0) as number[];
  txns
    .filter((t) => t.kind === "stamp")
    .forEach((t) => {
      const dayIdx = new Date(t.at).getDay();
      countsByDay[dayIdx] = (countsByDay[dayIdx] ?? 0) + 1;
    });

  const WEEK = [1, 2, 3, 4, 5, 6, 0].map((idx) => ({
    d: DAY_LABELS[idx]!,
    v: countsByDay[idx] ?? 0,
  }));
  const max = Math.max(1, ...WEEK.map((w) => w.v));

  const balList = Object.values(balances);
  const totalBal = balList.length;
  const now = Date.now();
  const DAY_MS = 86_400_000;
  const b1 = balList.filter((b) => b.lastVisit > 0 && now - b.lastVisit <= 6 * DAY_MS).length;
  const b2 = balList.filter(
    (b) => b.lastVisit > 0 && now - b.lastVisit > 6 * DAY_MS && now - b.lastVisit <= 14 * DAY_MS,
  ).length;
  const b3 = balList.filter(
    (b) => b.lastVisit > 0 && now - b.lastVisit > 14 * DAY_MS && now - b.lastVisit <= 30 * DAY_MS,
  ).length;
  const b4 = balList.filter((b) => b.lastVisit > 0 && now - b.lastVisit > 30 * DAY_MS).length;
  const pct = (n: number) => (totalBal > 0 ? Math.round((n / totalBal) * 100) : 0);

  const COHORT = [
    { k: "< 6 días", v: pct(b1) },
    { k: "7–14 días", v: pct(b2) },
    { k: "15–30 días", v: pct(b3) },
    { k: "> 30 días", v: pct(b4) },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead kicker={`${venue} · actividad real`} title="Analítica" />

      <section className="mt-6 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="surface rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="label-mono">Sellos por día</span>
            <span className="num text-sm">
              {WEEK.reduce((a, w) => a + w.v, 0).toLocaleString("es-MX")}
            </span>
          </div>
          <div className="mt-6 flex h-48 items-end gap-2">
            {WEEK.map((w) => (
              <div key={w.d} className="flex flex-1 flex-col items-center gap-2">
                <span className="num text-[10px] text-muted-foreground">{w.v}</span>
                <div
                  className={
                    w.v > 0 && w.v === max
                      ? "w-full rounded-t-sm bg-brand"
                      : "w-full rounded-t-sm bg-graphite-2"
                  }
                  style={{ height: `${w.v > 0 ? Math.max(8, (w.v / max) * 100) : 4}%` }}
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
                  <div
                    className={i === 0 ? "h-full bg-stamp" : "h-full bg-chart-3"}
                    style={{ width: `${c.v}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <AttributionBars attribution={analytics?.attribution} />
        <GoogleProfileCard
          placeId={rules?.placeId || ""}
          venue={rules?.venue || "Mi Negocio"}
          reviewClicks={analytics?.reviewClicks ?? 0}
        />
      </section>
    </div>
  );
}
