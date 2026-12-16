import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Calculator,
  Check,
  MessageCircle,
  Printer,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { BizRail } from "@/components/volum/BizSwitcher";
import { LegalFooter } from "@/components/volum/CookieConsent";
import { TelemetryTicker } from "@/components/volum/Ticker";
import { TopBar } from "@/components/volum/TopBar";
import { WalletPass } from "@/components/volum/WalletPass";
import { PLANS, PLAN_ORDER, formatMxn, type BillingInterval } from "@/lib/billing";
import { useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Volum Stamply — Tarjetas de lealtad digitales sin apps para negocios locales" },
      {
        name: "description",
        content:
          "Haz que tus clientes regresen más veces con tarjeta 3D PWA, POS con cámara, reactivación por WhatsApp y reseñas en Google Maps. Prueba gratis 14 días.",
      },
      { property: "og:title", content: "Volum Stamply — Lealtad digital sin apps ni hardware" },
      {
        property: "og:description",
        content:
          "El sistema de fidelización para cafeterías, barberías, restaurantes, spas, veterinarias y boutiques en México y LATAM.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommercialLanding,
});

const FAQS = [
  {
    q: "¿Mis clientes tienen que descargar alguna app?",
    a: "No. Escanean el QR de tu mostrador, ponen su nombre y WhatsApp en 10 segundos y guardan su tarjeta 3D directo en la pantalla de inicio de iPhone o Android.",
  },
  {
    q: "¿Qué pasa si un cliente pierde o cambia de celular?",
    a: "Nunca pierde sus sellos. Al abrir tu enlace solo toca 'Ya tengo tarjeta', ingresa su número de WhatsApp y recupera su progreso al instante.",
  },
  {
    q: "¿Mis empleados necesitan mi contraseña para sellar en caja?",
    a: "No. Puedes generar un enlace de Terminal POS aislada para la tablet o celular de caja, protegida con el PIN de 4 dígitos de cada cajero y sin acceso a tu panel administrativo.",
  },
  {
    q: "¿Cómo evitan que hagan trampa con capturas de pantalla?",
    a: "Cada tarjeta incluye un código QR TOTP criptográfico que rota cada 60 segundos y un bloqueo antifraude entre sellos en la terminal POS.",
  },
];

function CommercialLanding() {
  const { preset, rules, bizId } = useVolum();
  const [demoVenue, setDemoVenue] = useState("");
  const [interval, setInterval] = useState<BillingInterval>("monthly");

  // Calculadora interactiva de ROI
  const [dailyCustomers, setDailyCustomers] = useState(35);
  const [avgTicket, setAvgTicket] = useState(120);
  const retainedExtraVisitsMonth = Math.round(dailyCustomers * 30 * 0.12);
  const projectedExtraSalesMxn = retainedExtraVisitsMonth * avgTicket;
  const roiVsPro = Math.max(1, Math.round(projectedExtraSalesMxn / PLANS.pro.priceMonthlyMxn));

  const previewRules = {
    ...rules,
    venue: demoVenue.trim() || rules.venue,
  };

  return (
    <div className="min-h-screen">
      <TelemetryTicker />
      <TopBar />

      <main className="mx-auto max-w-6xl px-4 pb-24">
        {/* 1. HERO COMERCIAL */}
        <section className="grid gap-10 pb-12 pt-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:pt-16">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-[11px] font-mono font-semibold text-brand">
              <Sparkles className="size-3.5" />
              <span>14 días gratis · Sin App Store · Sin hardware extra</span>
            </div>

            <h1 className="display text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.02]">
              Convierte visitas sueltas en <span className="text-brand">clientes cada semana.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              Reemplaza tus tarjetas de cartón por una{" "}
              <strong className="text-foreground">tarjeta digital 3D</strong> con menú y
              promociones, escáner POS desde cualquier celular, reactivación por WhatsApp y
              acelerador de reseñas 5 estrellas en Google Maps.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild variant="brand" size="lg" className="h-12 px-6 text-sm font-bold">
                <Link to="/login">
                  Crea tu tarjeta gratis en 60 s <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="hairline" size="lg" className="h-12 px-5 text-sm">
                <a href="#precios">Ver planes en MXN</a>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-mono text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-emerald-500" /> QR rotativo antifraude
              </span>
              <span className="flex items-center gap-1.5">
                <Smartphone className="size-3.5 text-brand" /> iPhone y Android sin descargas
              </span>
              <span className="flex items-center gap-1.5">
                <Star className="size-3.5 text-gold" /> Más reseñas en Google Maps
              </span>
            </div>
          </div>

          {/* PREVISUALIZADOR INTERACTIVO EN VIVO */}
          <div className="surface rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label-mono text-brand">Pruébala con tu negocio ahora</span>
              <span className="text-[10px] font-mono text-muted-foreground">
                Toca "Info ↻" para girar
              </span>
            </div>

            <input
              type="text"
              value={demoVenue}
              onChange={(e) => setDemoVenue(e.target.value)}
              placeholder={`Escribe el nombre de tu negocio (ej. ${rules.venue})`}
              aria-label="Nombre de tu negocio para vista previa"
              className="h-10 w-full rounded-xl border border-hairline bg-obsidian px-3.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-brand"
            />

            <div className="flex justify-center">
              <WalletPass
                preset={preset}
                rules={previewRules}
                stamps={Math.max(1, previewRules.goal - 2)}
                redeemed={1}
                customer={{
                  id: "demo",
                  name: "Tu Cliente Frecuente",
                  phone: "+52 81 0000 0000",
                  tier: "Silver",
                }}
                serial={`ST-${bizId.slice(0, 3).toUpperCase()}-DEMO`}
              />
            </div>
          </div>
        </section>

        {/* SELECTOR DE GIROS */}
        <section className="pb-14">
          <div className="mb-3 flex items-center justify-between gap-4">
            <span className="label-mono">Explora ejemplos por giro comercial</span>
            <span className="label-mono hidden sm:inline">{preset.category}</span>
          </div>
          <BizRail />
        </section>

        {/* 2. LOS 4 PILARES DEL PRODUCTO */}
        <section className="py-12 border-t border-hairline space-y-8">
          <div className="max-w-2xl">
            <span className="label-mono text-brand">Todo incluido desde el día 1</span>
            <h2 className="display mt-2 text-3xl md:text-4xl">
              Diseñado para la velocidad real de un mostrador
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Smartphone,
                kicker: "Cliente final",
                title: "Tarjeta 3D + Mini-Web",
                body: "Sellos troquelados al frente y tu menú, promos, horarios y Google Maps al reverso. Recuperación instantánea con teléfono.",
              },
              {
                icon: ScanLine,
                kicker: "Operación en caja",
                title: "POS con Cámara y Modo Cajero",
                body: "Escanea QR rotativo TOTP, registra clientes sin QR en modo kiosco, suma +1 a +5 sellos por ticket y haz corte de turno.",
              },
              {
                icon: Printer,
                kicker: "Arranque físico",
                title: "Kit QR Imprimible + Clonador",
                body: "Descarga carteles listos para acrílico de mesa y clona los colores de tu tarjeta actual subiendo una sola foto.",
              },
              {
                icon: Star,
                kicker: "Crecimiento",
                title: "Reseñas Google + WhatsApp",
                body: "Pide la reseña justo cuando el cliente canjea su premio, reactiva inactivos (+14 días), celebra cumpleaños y premia referidos.",
              },
            ].map((item) => (
              <div key={item.title} className="surface rounded-2xl p-5 space-y-3">
                <div className="grid size-10 place-items-center rounded-xl bg-brand/10 border border-brand/20 text-brand">
                  <item.icon className="size-5" />
                </div>
                <div>
                  <span className="label-mono">{item.kicker}</span>
                  <h3 className="mt-1 font-bold text-base text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. CALCULADORA INTERACTIVA DE ROI */}
        <section className="py-12 border-t border-hairline">
          <div className="surface rounded-3xl p-6 md:p-8 grid gap-8 lg:grid-cols-[1fr_0.9fr] items-center">
            <div className="space-y-5">
              <div>
                <span className="label-mono text-emerald-500 flex items-center gap-1.5">
                  <Calculator className="size-3.5" /> Calculadora de retorno
                </span>
                <h2 className="display mt-2 text-3xl md:text-4xl">
                  ¿Cuánto vende extra tu negocio con Volum Stamply?
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Estimación conservadora basada en recuperar solo un 12% de visitas recurrentes
                  adicionales al mes.
                </p>
              </div>

              <div className="space-y-4">
                <label className="block space-y-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-muted-foreground">Clientes que atiendes al día</span>
                    <span className="font-bold text-foreground">{dailyCustomers} clientes/día</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={250}
                    step={5}
                    value={dailyCustomers}
                    onChange={(e) => setDailyCustomers(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-muted-foreground">Ticket promedio (MXN)</span>
                    <span className="font-bold text-foreground">{formatMxn(avgTicket)} MXN</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={1000}
                    step={10}
                    value={avgTicket}
                    onChange={(e) => setAvgTicket(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-4">
              <span className="label-mono text-emerald-600 dark:text-emerald-400">
                Impacto mensual proyectado
              </span>
              <div className="num text-4xl md:text-5xl font-bold text-foreground">
                +{formatMxn(projectedExtraSalesMxn)}{" "}
                <span className="text-base font-normal text-muted-foreground">MXN/mes</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Aproximadamente{" "}
                <strong className="text-foreground">
                  +{retainedExtraVisitsMonth} visitas extra
                </strong>{" "}
                al mes. Con el Plan Emprendedor Pro ({formatMxn(PLANS.pro.priceMonthlyMxn)}/mes),
                Volum Stamply se paga solo{" "}
                <strong className="text-emerald-600 dark:text-emerald-400">{roiVsPro}x</strong>.
              </p>
              <Button asChild variant="brand" size="lg" className="w-full font-bold">
                <Link to="/login">
                  Empezar mi prueba gratis de 14 días <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* 4. PLANES Y PRECIOS EN MXN */}
        <section id="precios" className="py-14 border-t border-hairline space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="label-mono text-brand">
                Precios transparentes en pesos mexicanos
              </span>
              <h2 className="display mt-2 text-3xl md:text-5xl">
                Empieza gratis, crece sin límites
              </h2>
            </div>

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
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {PLAN_ORDER.map((id) => {
              const p = PLANS[id];
              const price = interval === "annual" ? p.priceAnnualMxn : p.priceMonthlyMxn;
              return (
                <div
                  key={p.id}
                  className={cn(
                    "surface flex flex-col rounded-2xl p-5",
                    p.highlighted && "border-brand/60 ring-1 ring-brand/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-base text-foreground">{p.name}</h3>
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
                        {price === 0 ? "MXN" : interval === "annual" ? "MXN /año" : "MXN /mes"}
                      </span>
                    </div>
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
                    asChild
                    variant={p.highlighted ? "brand" : "hairline"}
                    className="mt-6 w-full text-xs font-semibold"
                  >
                    <Link to="/login">
                      {p.id === "free" ? "Comenzar gratis" : `Probar ${p.name} 14 días`}
                    </Link>
                  </Button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. PREGUNTAS FRECUENTES + CTA WHATSAPP */}
        <section className="py-12 border-t border-hairline grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <span className="label-mono">Preguntas frecuentes</span>
            <h2 className="display text-3xl">Resolvemos tus dudas en 1 minuto</h2>
            <div className="divide-y divide-hairline rounded-2xl border border-hairline bg-card/60">
              {FAQS.map((f) => (
                <div key={f.q} className="p-4 space-y-1.5">
                  <h3 className="text-sm font-semibold text-foreground">{f.q}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{f.a}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="surface rounded-3xl p-6 flex flex-col justify-between gap-6 self-start">
            <div className="space-y-3">
              <span className="label-mono text-emerald-500">Demo asistida en 10 minutos</span>
              <h3 className="display text-2xl">¿Quieres que configuremos tu negocio por ti?</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Escríbenos por WhatsApp, mándanos tu logo y en 10 minutos dejamos lista tu tarjeta
                3D, tu terminal de caja y tu kit imprimible para mostrador.
              </p>
            </div>
            <div className="space-y-2.5">
              <Button asChild variant="brand" size="lg" className="w-full font-bold">
                <Link to="/login">Crear cuenta gratis ahora</Link>
              </Button>
              <a
                href={`https://wa.me/528112345678?text=${encodeURIComponent(
                  "Hola, me interesa una demo rápida de Volum Stamply para mi negocio.",
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold transition-colors"
              >
                <MessageCircle className="size-4" /> Hablar por WhatsApp
              </a>
            </div>
          </div>
        </section>
      </main>
      <LegalFooter />
    </div>
  );
}
