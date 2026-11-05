import { createFileRoute } from "@tanstack/react-router";
import { BatteryFull, Gift, Plus, ScanLine, Search, ShieldAlert, Wifi, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { StampGrid } from "@/components/volum/StampGrid";
import { TopBar } from "@/components/volum/TopBar";
import { useNow } from "@/hooks/use-now";
import { fireRewardConfetti } from "@/lib/confetti";
import { cooldownLeft, isComplete, STAMP_COOLDOWN_MS } from "@/lib/loyalty";
import { sfx } from "@/lib/sound";
import { CUSTOMERS, HERO_CUSTOMER_ID, ago, customerById, passSerial, useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pos")({
  head: () => ({
    meta: [
      { title: "Terminal POS — VolumCards" },
      { name: "description", content: "Escanea la tarjeta del cliente con la cámara y valida sellos en un segundo." },
      { property: "og:title", content: "Terminal POS — VolumCards" },
      { property: "og:description", content: "Terminal de cajero para sellar y canjear premios desde cualquier teléfono o tablet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PosPage,
});

function PosPage() {
  const { preset, rules, balanceOf, txns, bizId, stamp, redeemReward } = useVolum();
  const now = useNow(250);
  const [query, setQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [impactKey, setImpactKey] = useState(0);

  const Icon = preset.icon;
  const selected = selectedId ? customerById(selectedId) : undefined;
  const bal = selectedId ? balanceOf(selectedId) : undefined;
  const complete = bal ? isComplete(bal.stamps, rules.goal) : false;
  const cd = bal && now ? cooldownLeft(bal.lastStampAt, now) : 0;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return CUSTOMERS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.replace(/\s/g, "").includes(q.replace(/\s/g, "")),
    ).slice(0, 5);
  }, [query]);

  const simulateScan = () => {
    if (scanning) return;
    setScanning(true);
    setSelectedId(null);
    setTimeout(() => {
      const pick =
        selectedId === null && !txns.some((t) => t.source === "pos" && !t.id.startsWith("seed"))
          ? HERO_CUSTOMER_ID
          : CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)]!.id;
      sfx.beep();
      setSelectedId(pick);
      setScanning(false);
    }, 300);
  };

  const onStamp = () => {
    if (!selected) return;
    const res = stamp(selected.id, "pos", { enforceCooldown: true });
    if (res.ok) {
      sfx.stamp();
      setImpactKey(Date.now());
      if (isComplete(res.balance.stamps, rules.goal)) setTimeout(() => sfx.reward(), 240);
    } else {
      sfx.deny();
      toast.error(res.reason === "cooldown" ? "Antifraude activo" : "Tarjeta completa", {
        description:
          res.reason === "cooldown" ? "Espera a que termine el temporizador." : "Canjea el premio primero.",
      });
    }
  };

  const onRedeem = () => {
    if (!selected) return;
    const res = redeemReward(selected.id, "pos");
    if (res.ok) {
      sfx.reward();
      fireRewardConfetti();
      toast.success("Premio entregado", { description: `${rules.reward} · ${selected.name}` });
    }
  };

  const clock = now ? new Date(now).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false }) : "--:--";

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 pt-6 lg:grid-cols-[480px_1fr]">
        {/* Terminal device */}
        <section className="surface overflow-hidden rounded-[28px] p-2">
          <div className="overflow-hidden rounded-[22px] border border-hairline bg-obsidian">
            {/* Hardware status bar */}
            <div className="flex items-center gap-3 border-b border-hairline px-4 py-2.5 font-mono text-[10.5px] uppercase tracking-wider">
              <span className="text-foreground">POS-TERM #01</span>
              <span className="text-muted-foreground">Cajero: Lucía P.</span>
              <span className="ml-auto flex items-center gap-1 text-stamp">
                <Wifi className="size-3" /> Online
              </span>
              <span className="flex items-center gap-1 text-foreground">
                <BatteryFull className="size-3.5" /> 98%
              </span>
              <span className="num text-foreground">{clock}</span>
            </div>

            <div className="p-4">
              {/* Camera viewport */}
              <div className="surface-sunken relative aspect-[4/3] overflow-hidden rounded-xl hairline-grid">
                {[
                  "left-5 top-5 border-l-2 border-t-2",
                  "right-5 top-5 border-r-2 border-t-2",
                  "bottom-5 left-5 border-b-2 border-l-2",
                  "bottom-5 right-5 border-b-2 border-r-2",
                ].map((c) => (
                  <span key={c} className={cn("absolute size-8 rounded-[3px] border-brand", c)} />
                ))}
                <span className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 border border-foreground/40" />
                <span className="absolute inset-x-8 h-0.5 animate-laser rounded-full bg-stamp shadow-[0_0_12px_2px] shadow-stamp/60" />
                <div className="absolute inset-x-0 bottom-3 flex justify-center">
                  <span className="label-mono rounded bg-obsidian/80 px-2 py-1">
                    {scanning ? (
                      <span className="text-stamp">Leyendo QR…</span>
                    ) : (
                      <>
                        Cámara trasera · <span className="animate-blink text-destructive">●</span> REC
                      </>
                    )}
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Nombre o teléfono"
                    aria-label="Buscar cliente"
                    className="h-11 w-full rounded-lg border border-hairline bg-graphite pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30"
                  />
                  {matches.length > 0 && (
                    <ul className="absolute inset-x-0 top-12 z-10 overflow-hidden rounded-lg border border-hairline bg-graphite">
                      {matches.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(c.id);
                              setQuery("");
                            }}
                            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-graphite-2"
                          >
                            <span>{c.name}</span>
                            <span className="num text-xs text-muted-foreground">{c.phone}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <Button variant="brand" size="lg" onClick={simulateScan} disabled={scanning}>
                  <ScanLine /> <span className="hidden sm:inline">Simular lectura</span> (0.3s)
                </Button>
              </div>

              {/* Customer panel */}
              <div className="mt-4 min-h-[260px]">
                {selected && bal ? (
                  <div className="rounded-xl border border-hairline bg-graphite p-4 rim">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="label-mono">{passSerial(bizId, selected.id)} · {selected.tier}</span>
                        <div className="display mt-1 truncate text-2xl">{selected.name}</div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          Última visita {ago(bal.lastVisit, now)} · {bal.redeemed} premios
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="text-right">
                          <div className="num text-3xl font-semibold leading-none">
                            {bal.stamps}
                            <span className="text-base text-muted-foreground">/{rules.goal}</span>
                          </div>
                          <span className="label-mono">{rules.unitPlural}</span>
                        </div>
                        <button
                          type="button"
                          aria-label="Cerrar cliente"
                          onClick={() => setSelectedId(null)}
                          className="rounded p-1 text-muted-foreground hover:text-foreground"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-4">
                      <StampGrid goal={rules.goal} stamps={bal.stamps} icon={Icon} size="sm" impactKey={impactKey} />
                    </div>
                    <div className="mt-4 grid gap-2">
                      <Button variant="stamp" size="xl" className="h-20 text-2xl" onClick={onStamp} disabled={complete || cd > 0}>
                        {cd > 0 ? (
                          <span className="flex items-center gap-2 text-base">
                            <ShieldAlert className="!size-5" /> Antifraude · <span className="num">{Math.ceil(cd / 1000)}s</span>
                          </span>
                        ) : (
                          <>
                            <Plus className="!size-7" strokeWidth={3} /> 1 SELLO
                          </>
                        )}
                      </Button>
                      {cd > 0 && (
                        <div className="h-1 overflow-hidden rounded-full bg-obsidian">
                          <div className="h-full bg-stamp transition-[width] duration-200" style={{ width: `${(cd / STAMP_COOLDOWN_MS) * 100}%` }} />
                        </div>
                      )}
                      <Button variant="redeem" size="xl" onClick={onRedeem} disabled={!complete}>
                        <Gift className="!size-5" /> CANJEAR PREMIO
                        <span className="hidden text-sm font-medium opacity-70 sm:inline">· {rules.reward}</span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid h-[260px] place-items-center rounded-xl border border-dashed border-hairline text-center">
                    <div>
                      <ScanLine className="mx-auto size-6 text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">Apunta al QR del cliente o búscalo por nombre.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Shift history */}
        <section>
          <div className="flex items-end justify-between border-b border-hairline pb-3">
            <div>
              <span className="label-mono">Turno en curso · {rules.venue}</span>
              <h2 className="display mt-1 text-3xl">Historial en vivo</h2>
            </div>
            <span className="num text-sm text-muted-foreground">{txns.length} tx</span>
          </div>
          <ol className="divide-y divide-hairline">
            {txns.slice(0, 14).map((t) => {
              const c = customerById(t.customerId);
              return (
                <li key={t.id} className="flex items-center gap-4 py-3">
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-md",
                      t.kind === "redeem" ? "bg-gold text-gold-foreground" : "bg-graphite-2 text-stamp",
                    )}
                  >
                    {t.kind === "redeem" ? <Gift className="size-4" /> : <Plus className="size-4" strokeWidth={3} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{c?.name}</div>
                    <div className="label-mono">
                      {t.kind === "redeem" ? `Canje · ${rules.reward}` : `+1 ${rules.unit}`} · {t.source}
                    </div>
                  </div>
                  <span className="num text-xs text-muted-foreground">{ago(t.at, now)}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </main>
    </div>
  );
}
