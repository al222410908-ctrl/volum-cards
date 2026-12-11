import { Link } from "@tanstack/react-router";
import { Cookie, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

export interface CookiePreferences {
  necessary: boolean;
  preferences: boolean;
  analytics: boolean;
}

const STORAGE_KEY = "stamply_cookie_consent_v1";

interface CookieCtx {
  preferences: CookiePreferences | null;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  acceptAll: () => void;
  acceptOnlyNecessary: () => void;
  savePreferences: (prefs: CookiePreferences) => void;
}

const CookieContext = createContext<CookieCtx | null>(null);

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<CookiePreferences | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setPreferences(JSON.parse(saved) as CookiePreferences);
      } else {
        setIsOpen(true);
      }
    } catch {
      setIsOpen(true);
    }
  }, []);

  const savePreferences = (prefs: CookiePreferences) => {
    const normalized: CookiePreferences = { ...prefs, necessary: true };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        window.dispatchEvent(new Event("cookie_consent_updated"));
      } catch {}
    }
    setPreferences(normalized);
    setIsOpen(false);
  };

  const acceptAll = () => savePreferences({ necessary: true, preferences: true, analytics: true });
  const acceptOnlyNecessary = () => savePreferences({ necessary: true, preferences: false, analytics: false });

  return (
    <CookieContext.Provider value={{ preferences, isOpen, setIsOpen, acceptAll, acceptOnlyNecessary, savePreferences }}>
      {children}
      <CookieBanner />
    </CookieContext.Provider>
  );
}

export function useCookieConsent() {
  const ctx = useContext(CookieContext);
  if (!ctx) {
    return {
      preferences: null,
      isOpen: false,
      setIsOpen: () => {},
      acceptAll: () => {},
      acceptOnlyNecessary: () => {},
      savePreferences: () => {},
    };
  }
  return ctx;
}

function CookieBanner() {
  const { preferences, isOpen, setIsOpen, acceptAll, acceptOnlyNecessary, savePreferences } = useCookieConsent();
  const [showDetails, setShowDetails] = useState(false);
  const [prefToggle, setPrefToggle] = useState(preferences?.preferences ?? true);
  const [analyticsToggle, setAnalyticsToggle] = useState(preferences?.analytics ?? false);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="Preferencias de cookies y almacenamiento"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl rounded-2xl border border-hairline bg-card/95 p-4 md:p-5 shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
            <Cookie className="size-4" />
          </span>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">Tu privacidad en Stamply</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Usamos almacenamiento esencial para mantener tu sesión, tu tarjeta digital y tu tema claro/oscuro. Puedes
              aceptar todas las cookies opcionales o quedarte solo con las esenciales.{" "}
              <Link to="/cookies" className="underline hover:text-foreground">
                Ver política de cookies
              </Link>
              .
            </p>
          </div>
        </div>
        {preferences && (
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="text-muted-foreground hover:text-foreground p-1"
            aria-label="Cerrar aviso de cookies"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {showDetails && (
        <div className="mt-4 space-y-2.5 rounded-xl border border-hairline bg-graphite p-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-emerald-500" /> Estrictamente necesarias
              </div>
              <p className="text-[11px] text-muted-foreground">Sesión de usuario, seguridad y saldo de tarjeta.</p>
            </div>
            <span className="font-mono text-[10px] uppercase text-emerald-600 dark:text-emerald-400">Activas</span>
          </div>

          <label className="flex items-center justify-between gap-3 pt-2 border-t border-hairline cursor-pointer">
            <div>
              <div className="font-semibold text-foreground">Preferencias de interfaz</div>
              <p className="text-[11px] text-muted-foreground">Recuerda tu tema blanco/oscuro y vista del panel.</p>
            </div>
            <input
              type="checkbox"
              checked={prefToggle}
              onChange={(e) => setPrefToggle(e.target.checked)}
              className="size-4 accent-brand rounded"
            />
          </label>

          <label className="flex items-center justify-between gap-3 pt-2 border-t border-hairline cursor-pointer">
            <div>
              <div className="font-semibold text-foreground">Analítica de producto</div>
              <p className="text-[11px] text-muted-foreground">Métricas internas anónimas para mejorar Stamply.</p>
            </div>
            <input
              type="checkbox"
              checked={analyticsToggle}
              onChange={(e) => setAnalyticsToggle(e.target.checked)}
              className="size-4 accent-brand rounded"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <Button type="button" variant="hairline" size="sm" onClick={acceptOnlyNecessary} className="flex-1 text-xs">
          Rechazar no esenciales
        </Button>
        <Button
          type="button"
          variant="hairline"
          size="sm"
          onClick={() =>
            showDetails
              ? savePreferences({ necessary: true, preferences: prefToggle, analytics: analyticsToggle })
              : setShowDetails(true)
          }
          className="text-xs gap-1.5"
        >
          <SlidersHorizontal className="size-3.5" />
          <span>{showDetails ? "Guardar selección" : "Configurar"}</span>
        </Button>
        <Button type="button" variant="brand" size="sm" onClick={acceptAll} className="flex-1 text-xs font-semibold">
          Aceptar todas
        </Button>
      </div>
    </div>
  );
}

export function LegalFooter({ className }: { className?: string }) {
  const { setIsOpen } = useCookieConsent();
  return (
    <footer className={`border-t border-hairline py-6 text-xs text-muted-foreground ${className || ""}`}>
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
        <span className="font-mono text-[11px]">
          © {new Date().getFullYear()} Stamply ·{" "}
          <a
            href="https://avtechsolutions.duckdns.org/"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-foreground transition-colors"
          >
            AV Tech Solutions
          </a>
        </span>
        <nav className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-medium">
          <Link to="/terminos" className="hover:text-foreground transition-colors">
            Términos de Uso
          </Link>
          <Link to="/privacidad" className="hover:text-foreground transition-colors">
            Aviso de Privacidad
          </Link>
          <Link to="/cookies" className="hover:text-foreground transition-colors">
            Cookies
          </Link>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="hover:text-foreground transition-colors underline underline-offset-4"
          >
            Configurar cookies
          </button>
        </nav>
      </div>
    </footer>
  );
}
