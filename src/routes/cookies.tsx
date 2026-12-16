import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Cookie, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LegalFooter, useCookieConsent } from "@/components/volum/CookieConsent";
import { TopBar } from "@/components/volum/TopBar";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Política de Cookies — Volum Stamply" },
      {
        name: "description",
        content: "Detalle de cookies y almacenamiento local utilizados por Volum Stamply.",
      },
    ],
  }),
  component: CookiesPage,
});

function CookiesPage() {
  const { setIsOpen, preferences } = useCookieConsent();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 space-y-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Volver al inicio
        </Link>

        <header className="space-y-2 border-b border-hairline pb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-graphite px-3 py-1 text-[11px] font-mono text-muted-foreground">
            <Cookie className="size-3.5 text-brand" /> Almacenamiento & Cookies
          </div>
          <h1 className="display text-3xl md:text-4xl">Política de Cookies</h1>
          <p className="text-xs font-mono text-muted-foreground">
            Estado actual:{" "}
            {preferences
              ? `Esenciales activas · Preferencias: ${preferences.preferences ? "Sí" : "No"} · Analítica: ${preferences.analytics ? "Sí" : "No"}`
              : "Pendiente de selección"}
          </p>
        </header>

        <div className="surface rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">Administra tu consentimiento</h2>
            <p className="text-xs text-muted-foreground">
              Puedes modificar o revocar tus preferencias de cookies en cualquier momento.
            </p>
          </div>
          <Button
            type="button"
            variant="brand"
            size="sm"
            onClick={() => setIsOpen(true)}
            className="gap-1.5 shrink-0"
          >
            <SlidersHorizontal className="size-3.5" /> Configurar cookies
          </Button>
        </div>

        <section className="space-y-4 text-sm text-muted-foreground">
          <div className="overflow-x-auto rounded-xl border border-hairline">
            <table className="w-full text-left text-xs">
              <thead className="bg-graphite text-foreground font-mono uppercase text-[10px]">
                <tr>
                  <th className="p-3">Categoría</th>
                  <th className="p-3">Clave / Almacenamiento</th>
                  <th className="p-3">Propósito</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                <tr>
                  <td className="p-3 font-semibold text-foreground">Estrictamente necesarias</td>
                  <td className="p-3 font-mono">sb-*-auth-token, stamply:customer_profile</td>
                  <td className="p-3">
                    Mantener sesión segura en Supabase y vincular tu pase digital.
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-foreground">Preferencias</td>
                  <td className="p-3 font-mono">stamply:theme, stamply_cookie_consent_v1</td>
                  <td className="p-3">
                    Recordar tu preferencia de tema claro/oscuro y tu decisión de cookies.
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-foreground">Analítica</td>
                  <td className="p-3 font-mono">Opcional (desactivada por defecto)</td>
                  <td className="p-3">
                    Métricas agregadas de rendimiento sin rastreadores publicitarios.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <LegalFooter />
    </div>
  );
}
