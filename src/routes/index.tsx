import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Smartphone, Star, Wallet } from "lucide-react";

import { BizRail } from "@/components/volum/BizSwitcher";
import { LegalFooter } from "@/components/volum/CookieConsent";
import { StampGrid } from "@/components/volum/StampGrid";
import { TelemetryTicker } from "@/components/volum/Ticker";
import { TopBar } from "@/components/volum/TopBar";
import { useVolum } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Stamply — Lealtad sin descargar apps" },
      {
        name: "description",
        content:
          "Tarjeta PWA para iPhone, Google Wallet en Android, POS con cámara y acelerador de reseñas de Google Maps.",
      },
      { property: "og:title", content: "Stamply — Lealtad sin descargar apps" },
      {
        property: "og:description",
        content: "El ecosistema de fidelización para cafeterías, barberías, gimnasios, spas, boutiques y veterinarias.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Hub,
});

function Hub() {
  const { preset, rules, balances, txns } = useVolum();
  const Icon = preset.icon;
  const activePasses = Object.keys(balances || {}).length;
  const totalStamps = Object.values(balances || {}).reduce((acc, b) => acc + b.stamps, 0);

  return (
    <div className="min-h-screen">
      <TelemetryTicker />
      <TopBar />

      <main className="mx-auto max-w-6xl px-4 pb-20">
        <section className="grid gap-8 pb-10 pt-12 md:grid-cols-[1.3fr_1fr] md:items-end md:pt-20">
          <div>
            <span className="label-mono">Fidelización · sin App Store · sin hardware</span>
            <h1 className="display mt-4 text-[clamp(2.75rem,8vw,6.25rem)]">
              Tu tarjeta de sellos,
              <br />
              <span className="text-brand">ahora en el bolsillo.</span>
            </h1>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-muted-foreground md:justify-self-end">
            Tus clientes la guardan en un toque. Tu cajero sella en un segundo con la cámara del teléfono.
            Al canjear el premio, piden la reseña de Google en su momento más feliz.
          </p>
        </section>

        <div className="mb-4 flex items-center justify-between gap-4">
          <span className="label-mono">Previsualiza por giro</span>
          <span className="label-mono hidden sm:inline">{preset.category}</span>
        </div>
        <BizRail />

        {/* Asymmetric bento */}
        <section className="mt-6 grid gap-3 md:grid-cols-6 md:grid-rows-[auto_auto]">
          {/* Card tile */}
          <Link
            to="/card"
            className="press group surface relative col-span-full overflow-hidden rounded-2xl p-6 md:col-span-4 md:row-span-2 md:p-8"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="label-mono">App 01 · /card</span>
                <h2 className="display mt-3 text-4xl md:text-5xl">Tarjeta PWA</h2>
                <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                  Pase vertical con sellos troquelados, QR rotativo y premio con confeti.
                </p>
              </div>
              <ArrowUpRight className="size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
              <div className="pass max-w-[340px] rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-brand text-brand-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <div className="label-mono">{preset.short}</div>
                    <div className="display text-lg">{rules.venue}</div>
                  </div>
                  <span className="num ml-auto text-2xl font-semibold">
                    {Math.min(rules.goal, totalStamps)}
                    <span className="text-sm text-muted-foreground">/{rules.goal}</span>
                  </span>
                </div>
                <div className="mt-5">
                  <StampGrid goal={rules.goal} stamps={Math.min(rules.goal, totalStamps)} icon={Icon} size="sm" />
                </div>
              </div>
              <dl className="grid grid-cols-3 gap-6 sm:grid-cols-1 sm:gap-3 sm:text-right">
                <div>
                  <dt className="label-mono">Unidad</dt>
                  <dd className="mt-1 text-sm font-medium">{rules.unitPlural}</dd>
                </div>
                <div>
                  <dt className="label-mono">Meta</dt>
                  <dd className="num mt-1 text-sm">{rules.goal} sellos</dd>
                </div>
                <div>
                  <dt className="label-mono">Premio</dt>
                  <dd className="mt-1 text-sm font-medium">{rules.reward}</dd>
                </div>
              </dl>
            </div>
          </Link>

          {/* POS tile */}
          <Link
            to="/pos"
            className="press group surface relative col-span-full overflow-hidden rounded-2xl p-6 md:col-span-2"
          >
            <div className="flex items-start justify-between">
              <span className="label-mono">App 02 · /pos</span>
              <ArrowUpRight className="size-5 text-muted-foreground group-hover:text-foreground" />
            </div>
            <h2 className="display mt-3 text-3xl">Terminal POS</h2>
            <div className="surface-sunken relative mt-5 h-24 overflow-hidden rounded-lg">
              <span className="absolute left-3 top-3 size-4 border-l-2 border-t-2 border-brand" />
              <span className="absolute right-3 top-3 size-4 border-r-2 border-t-2 border-brand" />
              <span className="absolute bottom-3 left-3 size-4 border-b-2 border-l-2 border-brand" />
              <span className="absolute bottom-3 right-3 size-4 border-b-2 border-r-2 border-brand" />
              <span className="absolute inset-x-6 h-px animate-laser bg-stamp" />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Escaneo con cámara en 0.3 s. Antifraude de 10 s.</p>
          </Link>

          {/* Admin tile */}
          <Link
            to="/admin"
            className="press group surface relative col-span-full overflow-hidden rounded-2xl p-6 md:col-span-2"
          >
            <div className="flex items-start justify-between">
              <span className="label-mono">App 03 · /admin</span>
              <ArrowUpRight className="size-5 text-muted-foreground group-hover:text-foreground" />
            </div>
            <h2 className="display mt-3 text-3xl">Panel Admin</h2>
            <div className="mt-5 flex items-baseline gap-3">
              <span className="num text-5xl font-semibold">{activePasses}</span>
              <span className="text-sm text-stamp">en vivo</span>
            </div>
            <span className="label-mono">Pases activos · {txns.length} movimientos en turno</span>
          </Link>
        </section>

        {/* Channel strip */}
        <section className="mt-3 grid gap-3 md:grid-cols-3">
          {[
            { icon: Smartphone, k: "iPhone", t: "PWA a pantalla completa", d: "Se guarda en inicio desde Safari, con avisos push." },
            { icon: Wallet, k: "Android", t: "Google Wallet", d: "Pase oficial vía Google Wallet API, sin costo." },
            { icon: Star, k: "Reseñas", t: "Acelerador Google Maps", d: "Invitación a reseñar justo al canjear el premio." },
          ].map((c) => (
            <div key={c.k} className="flex gap-4 rounded-2xl border border-hairline p-5">
              <c.icon className="mt-0.5 size-5 shrink-0 text-brand" />
              <div>
                <span className="label-mono">{c.k}</span>
                <div className="mt-1 font-semibold">{c.t}</div>
                <p className="mt-1 text-sm text-muted-foreground">{c.d}</p>
              </div>
            </div>
          ))}
        </section>
      </main>
      <LegalFooter />
    </div>
  );
}
