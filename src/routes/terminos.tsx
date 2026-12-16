import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, FileText } from "lucide-react";

import { LegalFooter } from "@/components/volum/CookieConsent";
import { TopBar } from "@/components/volum/TopBar";

export const Route = createFileRoute("/terminos")({
  head: () => ({
    meta: [
      { title: "Términos y Condiciones de Uso — Volum Stamply" },
      { name: "description", content: "Condiciones legales de uso de la plataforma de fidelización digital Volum Stamply." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 space-y-8">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Volver al inicio
        </Link>

        <header className="space-y-2 border-b border-hairline pb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-graphite px-3 py-1 text-[11px] font-mono text-muted-foreground">
            <FileText className="size-3.5 text-brand" /> Documento Legal
          </div>
          <h1 className="display text-3xl md:text-4xl">Términos y Condiciones de Uso</h1>
          <p className="text-xs font-mono text-muted-foreground">Última actualización: Diciembre 2026 · Volum Stamply</p>
        </header>

        <section className="space-y-6 text-sm leading-relaxed text-muted-foreground">
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">1. Objeto del Servicio</h2>
            <p>
              Volum Stamply es una plataforma tecnológica SaaS operada por Volum que permite a comercios físicos
              (“Comercios”) crear y administrar programas digitales de lealtad mediante tarjetas web progresivas (PWA),
              códigos QR y una terminal de registro en caja (POS), así como a sus consumidores (“Clientes”) acumular y
              canjear sellos digitales.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">2. Registro y Verificación de Cuentas</h2>
            <p>
              Para operar un panel de Comercio, el titular debe registrarse mediante correo electrónico verificado o
              autenticación de Google, proporcionando información veraz y evitando cuentas duplicadas o suplantación de
              identidad. Cada Comercio es responsable del resguardo de su contraseña y de los PIN de cajeros que genere.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">3. Reglas de Fidelidad y Premios</h2>
            <p>
              Las metas de sellos, sellos de bienvenida, premios intermedios, días de doble sello y recompensas finales
              son definidos exclusivamente por cada Comercio. Volum Stamply actúa únicamente como infraestructura tecnológica de
              registro; el cumplimiento y entrega física de los premios corresponde íntegramente al Comercio emisor.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">4. Uso Aceptable y Medidas Antifraude</h2>
            <p>
              Queda prohibido intentar manipular saldos de sellos, automatizar solicitudes contra los endpoints de la
              plataforma, realizar ingeniería inversa o usar enlaces de reseñas de Google Maps con prácticas prohibidas
              como el filtrado engañoso de reseñas (*review gating*). Nos reservamos el derecho de suspender cuentas ante
              uso abusivo.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">5. Propiedad Intelectual y Disponibilidad</h2>
            <p>
              El software, diseño visual, marca Volum Stamply y código fuente son propiedad de Volum. Cada
              Comercio conserva la titularidad sobre su logotipo, textos promocionales y base de clientes. El servicio se
              ofrece “tal cual”, realizando esfuerzos razonables de disponibilidad continua sobre infraestructura en la nube.
            </p>
          </div>
        </section>
      </main>
      <LegalFooter />
    </div>
  );
}
