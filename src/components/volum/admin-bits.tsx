import { ExternalLink, Star } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { mapsUrl } from "@/lib/businesses";
import { cn } from "@/lib/utils";

export function PageHead({ kicker, title, aside }: { kicker: string; title: string; aside?: ReactNode }) {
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
export function Metric({ value, label, delta, tone = "up" }: { value: string; label: string; delta?: string; tone?: "up" | "flat" }) {
  return (
    <div className="border-l border-hairline py-1 pl-5 first:border-l-0 first:pl-0 max-lg:[&:nth-child(3)]:border-l-0 max-lg:[&:nth-child(3)]:pl-0">
      <div className="flex items-baseline gap-2">
        <span className="num text-[clamp(2.25rem,4vw,3.25rem)] font-semibold leading-none">{value}</span>
        {delta && <span className={cn("font-mono text-xs", tone === "up" ? "text-stamp" : "text-muted-foreground")}>{delta}</span>}
      </div>
      <div className="label-mono mt-2">{label}</div>
    </div>
  );
}

export const ATTRIBUTION = [
  { label: "Sticker NFC mostrador", pct: 64 },
  { label: "QR en mesas", pct: 24 },
  { label: "WhatsApp", pct: 12 },
];

export function AttributionBars() {
  return (
    <div className="surface rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <span className="label-mono">Atribución de tráfico · GA4</span>
        <span className="label-mono">30 días</span>
      </div>
      <div className="mt-4 flex h-3 overflow-hidden rounded-sm">
        {ATTRIBUTION.map((a, i) => (
          <div
            key={a.label}
            className={cn(i === 0 ? "bg-brand" : i === 1 ? "bg-chart-2" : "bg-chart-3", "border-r border-graphite last:border-0")}
            style={{ width: `${a.pct}%` }}
          />
        ))}
      </div>
      <ul className="mt-4 grid gap-2.5">
        {ATTRIBUTION.map((a, i) => (
          <li key={a.label} className="flex items-center gap-3 text-sm">
            <span className={cn("size-2 rounded-[2px]", i === 0 ? "bg-brand" : i === 1 ? "bg-chart-2" : "bg-chart-3")} />
            <span className="flex-1">{a.label}</span>
            <span className="num">{a.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GoogleProfileCard({ placeId, venue }: { placeId: string; venue: string }) {
  return (
    <div className="surface rounded-2xl p-5">
      <span className="label-mono">Google Business Profile</span>
      <div className="mt-3 flex items-end gap-4">
        <span className="num text-6xl font-semibold leading-none">4.9</span>
        <div className="pb-1">
          <div className="flex gap-0.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className="size-4 fill-gold text-gold" />
            ))}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            <span className="num text-foreground">78</span> reseñas vía acelerador
          </div>
        </div>
      </div>
      <div className="mt-4 rounded-lg border border-hairline bg-obsidian px-3 py-2">
        <div className="label-mono">Place ID · {venue}</div>
        <div className="mt-1 truncate font-mono text-xs">{placeId}</div>
      </div>
      <Button asChild variant="hairline" className="mt-3 w-full">
        <a href={mapsUrl(placeId)} target="_blank" rel="noreferrer">
          Probar enlace en Google Maps <ExternalLink />
        </a>
      </Button>
    </div>
  );
}
