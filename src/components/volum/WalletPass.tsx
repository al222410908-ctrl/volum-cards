import {
  Clock,
  ExternalLink,
  Gift,
  MapPin,
  MessageCircle,
  RotateCw,
  Sparkles,
  Store,
  Wifi,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";

import { mapsUrl, resolveStampIcon, type BusinessPreset } from "@/lib/businesses";
import { computeCustomerTier, isDoubleStampDay } from "@/lib/loyalty";
import type { Customer, Rules } from "@/lib/store";
import { cn } from "@/lib/utils";

import { StampGrid } from "./StampGrid";

export function WalletPass({
  preset,
  rules,
  customer,
  stamps,
  redeemed = 0,
  serial,
  impactKey,
  footer,
  flippable = true,
  className,
}: {
  preset: BusinessPreset;
  rules: Rules;
  customer: Customer;
  stamps: number;
  redeemed?: number;
  serial: string;
  impactKey?: number | undefined;
  footer?: ReactNode;
  flippable?: boolean;
  className?: string | undefined;
}) {
  const [flipped, setFlipped] = useState(false);
  const Icon = resolveStampIcon(rules.stampIconKey, preset.icon);
  const doubleToday = isDoubleStampDay(rules.doubleStampDays, Date.now());
  const computedTier = computeCustomerTier({ stamps, redeemed });
  const displayTier =
    computedTier === "Gold VIP" ? "Gold VIP" : computedTier === "Silver" ? "Plata" : "Bronce";
  const progressPct = Math.min(100, Math.round((stamps / Math.max(1, rules.goal)) * 100));
  const milestoneAt = rules.milestoneAt ?? 0;
  const milestoneActive =
    milestoneAt > 0 && milestoneAt < rules.goal && Boolean(rules.milestoneReward);
  const aboutText = rules.about || preset.about;
  const cityText = rules.city || preset.city;
  const promoText = rules.promoText || preset.promoText;
  const hours = rules.hours || preset.hours || "Lun–Sáb 9:00 – 20:00";
  const menuItems =
    (rules.menuHighlights && rules.menuHighlights.length > 0
      ? rules.menuHighlights
      : preset.menuHighlights) ?? [];
  const showWatermark = rules.showWatermark !== false;

  const customStyleVars = rules.customColor
    ? ({
        "--brand": rules.customColor,
      } as React.CSSProperties)
    : undefined;

  const whatsappContactHref = rules.businessWhatsapp
    ? `https://wa.me/${rules.businessWhatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
        `Hola ${rules.venue}, soy ${customer.name} y te escribo desde mi tarjeta digital Volum Stamply.`,
      )}`
    : undefined;

  return (
    <div className={cn("card-3d-scene w-full max-w-[380px]", className)} style={customStyleVars}>
      <div className={cn("card-3d-inner relative w-full", flipped && "is-flipped")}>
        {/* ==================== FRENTE DE LA TARJETA ==================== */}
        <article
          className={cn(
            "pass card-3d-face relative w-full overflow-hidden rounded-[22px]",
            flipped && "pointer-events-none",
          )}
          aria-hidden={flipped}
        >
          {/* Fondo opcional replicado de la tarjeta física del negocio */}
          {rules.customCardBgUrl && (
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.14] bg-cover bg-center"
              style={{ backgroundImage: `url(${rules.customCardBgUrl})` }}
              aria-hidden
            />
          )}

          {/* Header */}
          <div className="relative flex items-center gap-3 px-5 pt-5">
            {rules.customLogoUrl ? (
              <img
                src={rules.customLogoUrl}
                alt={`Logo ${rules.venue}`}
                className="size-10 shrink-0 rounded-xl object-cover border border-hairline bg-card shadow-sm"
              />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-foreground shadow-sm">
                <Icon className="size-5" strokeWidth={2.2} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="label-mono truncate">{preset.category}</span>
                {doubleToday && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase text-amber-700 dark:text-amber-300">
                    <Zap className="size-2.5" /> 2x Hoy
                  </span>
                )}
              </div>
              <div className="display truncate text-xl">{rules.venue}</div>
            </div>
            {flippable ? (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-hairline bg-obsidian/70 px-2.5 py-1.5 text-[10px] font-mono font-semibold text-foreground hover:border-brand/60 hover:text-brand active:scale-95 transition-all"
                title="Girar tarjeta para ver menú, promo y ubicación"
              >
                <RotateCw className="size-3" />
                <span>Info</span>
              </button>
            ) : (
              <Wifi
                className="size-5 rotate-90 text-muted-foreground"
                aria-label="Contactless NFC"
              />
            )}
          </div>

          {/* Holder row + Progress Bar */}
          <div className="mt-5 border-y border-hairline px-5 py-4">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="label-mono">Titular</div>
                <div className="mt-1 truncate text-[15px] font-semibold">{customer.name}</div>
                <div className="mt-1 inline-flex items-center gap-1.5 rounded-sm border border-gold/40 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-gold">
                  Nivel {displayTier}
                </div>
              </div>
              <div className="text-right">
                <div className="label-mono">{rules.unitPlural}</div>
                <div className="num mt-1 text-4xl font-semibold leading-none">
                  {String(stamps).padStart(2, "0")}
                  <span className="text-lg text-muted-foreground">
                    /{String(rules.goal).padStart(2, "0")}
                  </span>
                </div>
              </div>
            </div>

            {/* Barra de progreso visual */}
            <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-obsidian/80">
              <div
                className="h-full rounded-full bg-brand transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Stamp grid */}
          <div className="px-5 pt-5">
            <StampGrid
              goal={rules.goal}
              stamps={stamps}
              icon={Icon}
              milestoneAt={milestoneActive ? milestoneAt : undefined}
              impactKey={impactKey}
            />
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="label-mono">Premio final</span>
              <span className="truncate text-sm font-medium">{rules.reward}</span>
            </div>

            {milestoneActive && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px]">
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  <Gift className="size-3" /> Sello {milestoneAt}:
                </span>
                <span className="truncate text-amber-900 dark:text-amber-100/90 font-medium">
                  {rules.milestoneReward}
                </span>
              </div>
            )}
          </div>

          {/* Perforation */}
          <div className="relative my-5 h-px">
            <div className="absolute inset-x-5 top-0 border-t border-dashed border-hairline" />
            <span className="absolute -left-3 -top-3 size-6 rounded-full border border-hairline bg-background" />
            <span className="absolute -right-3 -top-3 size-6 rounded-full border border-hairline bg-background" />
          </div>

          {footer && <div className="px-5 pb-4">{footer}</div>}

          <div className="flex items-center justify-between border-t border-hairline px-5 py-2.5">
            <span className="label-mono">{serial}</span>
            <span className="label-mono text-[9.5px]">
              {showWatermark ? "Volum Stamply · by Volum" : "Volum Stamply"}
            </span>
          </div>
        </article>

        {/* ==================== REVERSO 3D (MINI-WEB DEL NEGOCIO) ==================== */}
        {flippable && (
          <article
            className={cn(
              "pass card-3d-face card-3d-back absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[22px]",
              !flipped && "pointer-events-none",
            )}
            aria-hidden={!flipped}
          >
            <div className="space-y-3.5 p-5 overflow-y-auto scrollbar-none">
              {/* Header Reverso */}
              <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand/15 text-brand">
                    <Store className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="label-mono truncate">Mini-Perfil del Local</div>
                    <div className="truncate text-sm font-bold">{rules.venue}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFlipped(false)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-hairline bg-obsidian/80 px-2.5 py-1.5 text-[10px] font-mono font-semibold text-foreground hover:border-brand/60 hover:text-brand active:scale-95 transition-all"
                >
                  <RotateCw className="size-3" />
                  <span>Sellos</span>
                </button>
              </div>

              {/* Acerca de la PyME */}
              {(aboutText || cityText) && (
                <div className="space-y-1">
                  {aboutText && (
                    <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                      {aboutText}
                    </p>
                  )}
                  {cityText && (
                    <div className="inline-flex items-center gap-1 text-[10px] font-mono text-muted-foreground/80">
                      <MapPin className="size-3 text-brand" /> {cityText}
                    </div>
                  )}
                </div>
              )}

              {/* Promo del día */}
              {promoText && (
                <div className="rounded-xl border border-brand/30 bg-brand/10 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase text-brand">
                    <Sparkles className="size-3" /> Promo Destacada
                  </div>
                  <p className="text-xs leading-relaxed text-foreground/95 font-medium">
                    {promoText}
                  </p>
                </div>
              )}

              {/* Menú / Catálogo rápido */}
              {menuItems.length > 0 && (
                <div className="space-y-1.5">
                  <div className="label-mono">Favoritos de la casa</div>
                  <div className="rounded-xl border border-hairline bg-obsidian/50 divide-y divide-hairline">
                    {menuItems.slice(0, 3).map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <span className="truncate font-medium pr-2">{item.name}</span>
                        <span className="num shrink-0 font-semibold text-brand">{item.price}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Horario y Acciones */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="size-3.5 shrink-0 text-brand" />
                  <span className="truncate">{hours}</span>
                </div>

                <div
                  className={cn("grid gap-2", whatsappContactHref ? "grid-cols-2" : "grid-cols-1")}
                >
                  <a
                    href={mapsUrl(rules.placeId)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-obsidian/80 px-3 py-2 text-xs font-semibold hover:border-brand/50 transition-colors"
                  >
                    <MapPin className="size-3.5 text-brand" />
                    <span>Google Maps</span>
                    <ExternalLink className="size-3 opacity-60" />
                  </a>

                  {whatsappContactHref && (
                    <a
                      href={whatsappContactHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-600/15 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/25 transition-colors"
                    >
                      <MessageCircle className="size-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-hairline px-5 py-2.5">
              <span className="label-mono">{serial}</span>
              <span className="label-mono text-[9.5px]">
                {showWatermark ? "Creado con Volum Stamply" : "Volum Stamply"}
              </span>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
