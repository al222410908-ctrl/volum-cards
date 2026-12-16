import { ExternalLink, Star } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { mapsUrl } from "@/lib/businesses";
import type { AttributionStats } from "@/lib/store";
import { cn } from "@/lib/utils";

export function PageHead({
  kicker,
  title,
  aside,
}: {
  kicker: string;
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
      <div>
        <span className="label-mono">{kicker}</span>
        <h1 className="display mt-2 text-4xl md:text-5xl">{title}</h1>
      </div>
      {aside}
    </div>
  );
}

/** Type-first metric: big mono number, delta, mono label. No icon bubbles. */
export function Metric({
  value,
  label,
  delta,
  tone = "up",
}: {
  value: string;
  label: string;
  delta?: string;
  tone?: "up" | "flat";
}) {
  return (
    <div className="border-l border-hairline py-1 pl-5 first:border-l-0 first:pl-0 max-lg:[&:nth-child(3)]:border-l-0 max-lg:[&:nth-child(3)]:pl-0">
      <div className="flex items-baseline gap-2">
        <span className="num text-[clamp(2.25rem,4vw,3.25rem)] font-semibold leading-none">
          {value}
        </span>
        {delta && (
          <span
            className={cn(
              "font-mono text-xs",
              tone === "up" ? "text-stamp" : "text-muted-foreground",
            )}
          >
            {delta}
          </span>
        )}
      </div>
      <div className="label-mono mt-2">{label}</div>
    </div>
  );
}

export function AttributionBars({ attribution }: { attribution?: AttributionStats }) {
  const stats = attribution ?? { nfc: 0, qr: 0, whatsapp: 0, direct: 0 };
  const total = stats.nfc + stats.qr + stats.whatsapp + stats.direct;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  const items = [
    { label: "Sticker NFC mostrador", count: stats.nfc, pct: pct(stats.nfc), bar: "bg-brand" },
    { label: "QR en mesas y kit", count: stats.qr, pct: pct(stats.qr), bar: "bg-chart-2" },
    {
      label: "WhatsApp y referidos",
      count: stats.whatsapp,
      pct: pct(stats.whatsapp),
      bar: "bg-chart-3",
    },
    {
      label: "Acceso directo",
      count: stats.direct,
      pct: pct(stats.direct),
      bar: "bg-muted-foreground/50",
    },
  ];

  return (
    <div className="surface rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <span className="label-mono">Atribución de tráfico real</span>
        <span className="label-mono">{total} visitas</span>
      </div>
      {total === 0 ? (
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
          Aún no hay escaneos registrados. Imprime tu Kit de Mostrador o comparte tu enlace con
          parámetros <span className="font-mono text-foreground">?src=qr</span>,{" "}
          <span className="font-mono text-foreground">?src=nfc</span> o{" "}
          <span className="font-mono text-foreground">?src=wa</span>.
        </p>
      ) : (
        <>
          <div className="mt-4 flex h-3 overflow-hidden rounded-sm bg-obsidian">
            {items
              .filter((a) => a.count > 0)
              .map((a) => (
                <div
                  key={a.label}
                  className={cn(a.bar, "border-r border-graphite last:border-0")}
                  style={{ width: `${a.pct}%` }}
                />
              ))}
          </div>
          <ul className="mt-4 grid gap-2.5">
            {items.map((a) => (
              <li key={a.label} className="flex items-center gap-3 text-sm">
                <span className={cn("size-2 rounded-[2px]", a.bar)} />
                <span className="flex-1">{a.label}</span>
                <span className="num text-xs text-muted-foreground">{a.count}</span>
                <span className="num w-10 text-right">{a.pct}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function GoogleProfileCard({
  placeId,
  venue,
  reviewClicks = 0,
}: {
  placeId: string;
  venue: string;
  reviewClicks?: number;
}) {
  const hasPlaceId = Boolean(placeId && !placeId.startsWith("ChIJ-demo-"));
  return (
    <div className="surface rounded-2xl p-5">
      <span className="label-mono">Google Business Profile</span>
      <div className="mt-3 flex items-end gap-4">
        <span className="num text-5xl font-semibold leading-none">{reviewClicks}</span>
        <div className="pb-1">
          <div className="flex gap-0.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className="size-4 fill-gold text-gold" />
            ))}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            {reviewClicks === 1 ? "clic hacia reseña en Google" : "clics hacia reseñas en Google"}
          </div>
        </div>
      </div>
      <div className="mt-4 rounded-lg border border-hairline bg-obsidian px-3 py-2">
        <div className="label-mono">Place ID · {venue}</div>
        <div className="mt-1 truncate font-mono text-xs">
          {placeId || "Sin configurar (agrégalo en Reglas y Negocio)"}
        </div>
      </div>
      <Button asChild variant="hairline" className="mt-3 w-full" disabled={!hasPlaceId}>
        <a
          href={hasPlaceId ? mapsUrl(placeId) : "#"}
          target={hasPlaceId ? "_blank" : undefined}
          rel="noreferrer"
        >
          {hasPlaceId ? "Probar enlace en Google Maps" : "Configura tu Place ID en Reglas"}{" "}
          <ExternalLink />
        </a>
      </Button>
    </div>
  );
}
