import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { LegalFooter } from "@/components/volum/CookieConsent";
import { TopBar } from "@/components/volum/TopBar";

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: "Aviso de Privacidad — Volum Stamply" },
      { name: "description", content: "Cómo recabamos, protegemos y tratamos tus datos personales en Volum Stamply." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 space-y-8">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Volver al inicio
        </Link>

        <header className="space-y-2 border-b border-hairline pb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-graphite px-3 py-1 text-[11px] font-mono text-muted-foreground">
            <ShieldCheck className="size-3.5 text-emerald-500" /> Protección de Datos
          </div>
          <h1 className="display text-3xl md:text-4xl">Aviso de Privacidad</h1>
          <p className="text-xs font-mono text-muted-foreground">Última actualización: Diciembre 2026 · Volum Stamply</p>
        </header>

        <section className="space-y-6 text-sm leading-relaxed text-muted-foreground">
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">1. Datos Personales que Recabamos</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Comercios (Dueños y Gerentes):</strong> Nombre completo, correo electrónico, nombre comercial del
                negocio, ciudad y configuración del programa de lealtad.
              </li>
              <li>
                <strong>Clientes finales (Titulares de tarjeta):</strong> Nombre y número de teléfono / WhatsApp para
                identificar su pase digital y mostrarle su progreso de sellos.
              </li>
              <li>
                <strong>Registros operativos:</strong> Fecha y hora de sellos o canjes e identificador del cajero que los
                registró en el POS.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">2. Finalidad del Tratamiento</h2>
            <p>
              Los datos se utilizan estrictamente para autenticar tu cuenta, prevenir registros duplicados, sincronizar en
              tiempo real el saldo de sellos entre la terminal del comercio y tu tarjeta digital, y facilitar el contacto
              directo por WhatsApp cuando así lo decida el usuario o el comercio. No vendemos ni alquilamos bases de
              datos a terceros.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">3. Proveedores Tecnológicos (Encargados)</h2>
            <p>Para operar la plataforma utilizamos exclusivamente los siguientes servicios de infraestructura:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Supabase:</strong> Base de datos PostgreSQL, autenticación segura (correo verificado y Google
                OAuth) y sincronización en tiempo real.
              </li>
              <li>
                <strong>Vercel:</strong> Alojamiento web y entrega segura mediante HTTPS.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">4. Tus Derechos (Acceso, Rectificación y Eliminación)</h2>
            <p>
              Puedes solicitar en cualquier momento la consulta, corrección o eliminación definitiva de tu cuenta y datos
              personales asociados contactando directamente al soporte de Volum Stamply o al comercio emisor de tu tarjeta.
            </p>
          </div>
        </section>
      </main>
      <LegalFooter />
    </div>
  );
}
