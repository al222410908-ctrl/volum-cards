import { createFileRoute } from "@tanstack/react-router";
import {
  Cake,
  CheckCircle2,
  Gift,
  History,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  Share2,
  Smartphone,
  Sparkles,
  Star,
  Store,
  User,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AddToHomeSheet } from "@/components/volum/AddToHomeSheet";
import { PassQR } from "@/components/volum/PassQR";
import { ReviewModal } from "@/components/volum/ReviewModal";
import { WalletPass } from "@/components/volum/WalletPass";
import { useNow } from "@/hooks/use-now";
import { fireRewardConfetti } from "@/lib/confetti";
import { computeCustomerTier, isComplete } from "@/lib/loyalty";
import { sfx } from "@/lib/sound";
import { ThemeToggle } from "@/lib/theme";
import {
  ago,
  customerById,
  findCustomerByPhone,
  getCustomerWalletCards,
  getStoredCustomerProfile,
  getWhatsAppLoyaltyUrl,
  passSerial,
  recordCustomerWalletVisit,
  saveCustomerProfile,
  useVolum,
  type AttributionChannel,
  type Customer,
  type SavedWalletCard,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/card")({
  validateSearch: (search: Record<string, unknown>) => ({
    bizId: typeof search.bizId === "string" ? search.bizId : undefined,
    customerId: typeof search.customerId === "string" ? search.customerId : undefined,
    ref: typeof search.ref === "string" ? search.ref : undefined,
    src: typeof search.src === "string" ? search.src : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Mi tarjeta de lealtad — Volum Stamply" },
      {
        name: "description",
        content:
          "Tu tarjeta digital de sellos con QR rotativo. Guárdala en tu pantalla de inicio sin descargar apps.",
      },
      { property: "og:title", content: "Mi tarjeta de lealtad — Volum Stamply" },
      {
        property: "og:description",
        content: "Junta sellos, canjea premios y lleva tu tarjeta siempre contigo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CardPage,
});

function resolveAttributionChannel(src?: string, ref?: string): AttributionChannel {
  const normalized = (src || "").toLowerCase();
  if (normalized === "nfc") return "nfc";
  if (normalized === "qr") return "qr";
  if (normalized === "wa" || normalized === "whatsapp" || ref) return "whatsapp";
  return "direct";
}

function CardPage() {
  const {
    bizId: searchBizId,
    customerId: searchCustomerId,
    ref: referralCode,
    src,
  } = Route.useSearch();
  const {
    preset,
    rules,
    balanceOf,
    txns = [],
    bizId,
    setBiz,
    grantWelcomeStamps,
    trackAttribution,
    trackReviewClick,
  } = useVolum();
  const now = useNow(30_000);

  useEffect(() => {
    if (searchBizId && searchBizId !== bizId) {
      setBiz(searchBizId);
    }
  }, [searchBizId, bizId, setBiz]);

  const activeBizId = searchBizId || bizId;

  // Registrar atribución real de tráfico una sola vez por sesión y comercio
  useEffect(() => {
    if (typeof window === "undefined") return;
    const channel = resolveAttributionChannel(src, referralCode);
    const guardKey = `stamply:attr:${activeBizId}:${channel}`;
    try {
      if (!sessionStorage.getItem(guardKey)) {
        sessionStorage.setItem(guardKey, "1");
        trackAttribution(channel, activeBizId);
      }
    } catch {}
  }, [activeBizId, src, referralCode, trackAttribution]);

  // 1. Identificar si el cliente ya está registrado en este teléfono o si es nuevo
  const [customer, setCustomer] = useState<Customer>(() => {
    if (searchCustomerId) return customerById(searchCustomerId);
    const saved = getStoredCustomerProfile();
    if (saved) return saved;
    return {
      id: "pending",
      name: "Nuevo Cliente",
      phone: "",
      tier: "Bronze",
    };
  });

  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() => {
    if (searchCustomerId) return false;
    if (typeof window === "undefined") return false;
    return !getStoredCustomerProfile();
  });

  const [authMode, setAuthMode] = useState<"register" | "recover">("register");
  const [inputName, setInputName] = useState("");
  const [inputPhone, setInputPhone] = useState("");
  const [inputBirthday, setInputBirthday] = useState("");
  const [registerError, setRegisterError] = useState("");
  const [registering, setRegistering] = useState(false);

  const balance = balanceOf(customer.id);
  const serial = passSerial(activeBizId, customer.id);
  const goal = rules?.goal || 8;
  const reward = rules?.reward || "Premio de fidelidad";
  const venue = rules?.venue || "Mi Negocio";
  const unitPlural = rules?.unitPlural || "Consumos";
  const placeId = rules?.placeId || "";
  const complete = isComplete(balance.stamps, goal);

  const [impactKey, setImpactKey] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [review, setReview] = useState(false);
  const [walletCards, setWalletCards] = useState<SavedWalletCard[]>([]);

  // Guardar este negocio en "Mis Tarjetas" para cambio rápido entre comercios locales
  useEffect(() => {
    if (customer.id !== "pending" && activeBizId && venue) {
      recordCustomerWalletVisit(activeBizId, venue);
      setWalletCards(getCustomerWalletCards());
    }
  }, [customer.id, activeBizId, venue]);

  // Historial reciente del cliente en este negocio
  const myHistory = useMemo(
    () => txns.filter((t) => t.customerId === customer.id && !t.voided).slice(0, 5),
    [txns, customer.id],
  );

  // Reaccionar en tiempo real cuando el POS sella o canjea el premio del cliente
  const prevBalanceRef = useRef<{ stamps: number; redeemed: number } | null>(null);
  useEffect(() => {
    const prev = prevBalanceRef.current;
    prevBalanceRef.current = { stamps: balance.stamps, redeemed: balance.redeemed };
    if (!prev || customer.id === "pending") return;

    if (balance.redeemed > prev.redeemed) {
      sfx.reward();
      fireRewardConfetti();
      toast.success("¡Premio canjeado!", { description: `Disfruta tu ${reward.toLowerCase()}.` });
      if (placeId) {
        setTimeout(() => setReview(true), 700);
      }
    } else if (balance.stamps > prev.stamps) {
      sfx.stamp();
      setImpactKey(Date.now());
      if (isComplete(balance.stamps, goal)) {
        setTimeout(() => sfx.reward(), 240);
        toast.success("¡Meta completada!", { description: `Ya puedes canjear: ${reward}` });
      }
    }
  }, [balance.stamps, balance.redeemed, customer.id, goal, placeId, reward]);

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError("");
    const cleanPhone = inputPhone.trim().replace(/\s+/g, "");
    if (cleanPhone.length < 8) {
      setRegisterError("Ingresa el número de WhatsApp/teléfono con el que te registraste.");
      return;
    }

    setRegistering(true);
    try {
      const existing = await findCustomerByPhone(cleanPhone);
      if (!existing) {
        setRegisterError(
          "No encontramos una tarjeta con ese número. Cambia a 'Soy nuevo' para registrarte en 10 segundos.",
        );
        return;
      }
      await saveCustomerProfile(existing, activeBizId, { skipBalanceReset: true });
      setCustomer(existing);
      setOnboardingOpen(false);
      sfx.beep();
      toast.success(`¡Bienvenido de vuelta, ${existing.name}!`, {
        description: "Recuperamos tu tarjeta y tus sellos acumulados.",
      });
    } catch {
      setRegisterError("No pudimos buscar tu tarjeta ahora. Intenta de nuevo.");
    } finally {
      setRegistering(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError("");
    if (!inputName.trim()) {
      setRegisterError("Por favor ingresa tu nombre completo.");
      return;
    }
    const cleanPhone = inputPhone.trim().replace(/\s+/g, "");
    if (cleanPhone.length < 8) {
      setRegisterError("Ingresa un número de teléfono o WhatsApp válido.");
      return;
    }

    setRegistering(true);
    try {
      // Evitar duplicados: si el número ya existe, recuperar automáticamente
      const existing = await findCustomerByPhone(cleanPhone);
      if (existing) {
        await saveCustomerProfile(existing, activeBizId, { skipBalanceReset: true });
        setCustomer(existing);
        setOnboardingOpen(false);
        sfx.beep();
        toast.success(`¡Ya tenías tarjeta, ${existing.name}!`, {
          description: "Vinculamos tu pase existente para no perder tus sellos.",
        });
        return;
      }

      const generatedId = `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      let birthdayMmDd: string | undefined;
      if (inputBirthday && /^\d{4}-\d{2}-\d{2}$/.test(inputBirthday)) {
        birthdayMmDd = inputBirthday.slice(5);
      }

      const newCust: Customer = {
        id: generatedId,
        name: inputName.trim(),
        phone: cleanPhone.startsWith("+") ? cleanPhone : `+52 ${cleanPhone}`,
        tier: computeCustomerTier({ stamps: 0, redeemed: 0 }),
        ...(birthdayMmDd ? { birthday: birthdayMmDd } : {}),
        ...(referralCode ? { referredBy: referralCode } : {}),
      };

      await saveCustomerProfile(newCust, activeBizId);
      const initialBal = grantWelcomeStamps(newCust.id, activeBizId);
      setCustomer(newCust);
      setOnboardingOpen(false);
      sfx.stamp();
      fireRewardConfetti();
      if (initialBal.stamps > 0) {
        toast.success(`¡Bienvenido, ${newCust.name}!`, {
          description: `Regalo de bienvenida: ya tienes ${initialBal.stamps} ${initialBal.stamps === 1 ? "sello" : "sellos"} en ${venue}${referralCode ? " (tu amigo ganará bono en tu primer consumo en caja)" : ""}.`,
        });
      } else {
        toast.success(`¡Bienvenido, ${newCust.name}!`, {
          description: `Tu tarjeta digital de ${venue} está lista para acumular sellos.`,
        });
      }
    } catch {
      setRegisterError("Ocurrió un error al guardar tu tarjeta. Intenta de nuevo.");
    } finally {
      setRegistering(false);
    }
  };

  const personalCardUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/card?bizId=${encodeURIComponent(activeBizId)}&customerId=${encodeURIComponent(customer.id)}&src=wa`
      : `https://stamply.app/card?bizId=${encodeURIComponent(activeBizId)}&customerId=${encodeURIComponent(customer.id)}&src=wa`;

  const handleSaveToWhatsApp = () => {
    const url = getWhatsAppLoyaltyUrl({
      phone: customer.phone,
      customerName: customer.name,
      venue,
      stamps: balance.stamps,
      goal,
      reward,
      unitPlural,
      cardUrl: personalCardUrl,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const referralBonus = rules?.referralBonusStamps ?? 1;

  return (
    <div className="min-h-screen">
      {/* Cabecera exclusiva para el cliente */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground font-black text-xs">
              VS
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-bold text-xs tracking-tight text-foreground truncate max-w-[180px]">
                {venue}
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">
                Tarjeta Digital · Volum Stamply
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {customer.id !== "pending" && (
              <button
                type="button"
                onClick={() => {
                  setAuthMode("recover");
                  setOnboardingOpen(true);
                }}
                title="Cambiar o recuperar cuenta por teléfono"
                className="inline-flex items-center gap-1 rounded-lg border border-hairline px-2 py-1 text-[10px] font-mono text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3" />
                <span>Cambiar</span>
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pb-20 pt-5">
        {/* Selector "Mis Tarjetas" si el cliente tiene tarjetas en varios negocios locales */}
        {walletCards.length > 1 && (
          <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {walletCards.map((card) => (
              <button
                key={card.bizId}
                type="button"
                onClick={() => setBiz(card.bizId)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                  card.bizId === activeBizId
                    ? "border-brand bg-brand/15 text-brand font-semibold"
                    : "border-hairline bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <Store className="size-3" />
                <span className="max-w-[120px] truncate">{card.venue}</span>
              </button>
            ))}
          </div>
        )}

        <WalletPass
          preset={preset}
          rules={rules}
          stamps={balance.stamps}
          redeemed={balance.redeemed}
          customer={customer}
          serial={serial}
          impactKey={impactKey}
        />

        {/* Dynamic rotating QR code */}
        <div className="mt-4">
          <PassQR serial={serial} customerId={customer.id} />
        </div>

        {/* Flujo honesto y directo: Pantalla de Inicio (PWA) + WhatsApp */}
        <div className="surface mt-4 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="label-mono">Lleva tu tarjeta siempre</span>
            <span className="text-[11px] font-mono text-emerald-500 flex items-center gap-1">
              <CheckCircle2 className="size-3" /> Sin descargar apps
            </span>
          </div>

          <div className="grid gap-2">
            <Button
              type="button"
              variant="brand"
              size="default"
              className="w-full text-xs font-semibold h-11"
              onClick={() => setSheet(true)}
            >
              <Smartphone className="size-4 mr-1.5" /> Guardar en Pantalla de Inicio (iPhone y
              Android)
            </Button>

            <button
              type="button"
              onClick={handleSaveToWhatsApp}
              className="w-full h-10 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageCircle className="size-3.5" />
              <span>Enviar enlace directo a mi WhatsApp</span>
            </button>
          </div>

          <div className="pt-2 border-t border-hairline text-center">
            {complete ? (
              <p className="text-xs font-semibold text-gold">
                ¡Tarjeta completa! Muestra tu QR en caja para canjear: {reward}.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Faltan{" "}
                <span className="num text-foreground font-semibold">
                  {Math.max(0, goal - balance.stamps)}
                </span>{" "}
                {unitPlural.toLowerCase()} para tu {reward.toLowerCase()}.
              </p>
            )}
          </div>
        </div>

        {/* Historial reciente de visitas del cliente */}
        {myHistory.length > 0 && (
          <div className="surface mt-4 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="label-mono flex items-center gap-1.5">
                <History className="size-3 text-brand" /> Tus últimos movimientos
              </span>
              <span className="num text-[11px] text-muted-foreground">
                {balance.redeemed} premio(s) canjeados
              </span>
            </div>
            <ul className="divide-y divide-hairline">
              {myHistory.map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2 text-xs">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    {t.kind === "redeem" ? (
                      <Gift className="size-3.5 text-gold" />
                    ) : (
                      <Plus className="size-3.5 text-stamp" />
                    )}
                    {t.kind === "redeem"
                      ? `Canje: ${reward}`
                      : `+${t.count ?? 1} sello${(t.count ?? 1) > 1 ? "s" : ""}`}
                  </span>
                  <span className="num text-[11px] text-muted-foreground">{ago(t.at, now)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Reseña rápida si el comercio configuró Place ID */}
        {placeId && !placeId.startsWith("ChIJ-demo-") && (
          <div className="surface mt-4 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Star className="size-3.5 fill-gold text-gold shrink-0" />
                <span className="truncate">¿Te encantó {venue}?</span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Déjanos una reseña en Google Maps en 30 segundos.
              </p>
            </div>
            <Button
              variant="hairline"
              size="sm"
              className="shrink-0 text-xs"
              onClick={() => setReview(true)}
            >
              Calificar
            </Button>
          </div>
        )}

        {/* Invita a un amigo (Referidos bilaterales) */}
        <div className="surface mt-4 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Share2 className="size-3.5 text-brand shrink-0" />
              <span className="truncate">Invita a un amigo y gana +{referralBonus} sello</span>
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Tu amigo recibe bienvenida y tú ganas +{referralBonus} sello en su primer consumo en
              caja.
            </p>
          </div>
          <Button
            variant="hairline"
            size="sm"
            className="shrink-0 text-xs"
            onClick={() => {
              const url =
                typeof window !== "undefined"
                  ? `${window.location.origin}/card?bizId=${encodeURIComponent(activeBizId)}&ref=${encodeURIComponent(customer.id)}&src=wa`
                  : "";
              if (typeof navigator !== "undefined" && navigator.share) {
                navigator
                  .share({
                    title: `Tarjeta de ${venue}`,
                    text: `¡Saca tu tarjeta de sellos de ${venue} sin descargar apps y empieza con regalo de bienvenida!`,
                    url,
                  })
                  .catch(() => {});
              } else if (typeof navigator !== "undefined" && navigator.clipboard) {
                navigator.clipboard.writeText(url);
                toast.success("Enlace de invitación copiado");
              }
            }}
          >
            Compartir
          </Button>
        </div>
      </main>

      {/* MODAL DE BIENVENIDA: REGISTRO O RECUPERACIÓN POR TELÉFONO */}
      {onboardingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl border border-hairline bg-card p-6 text-foreground space-y-4 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <div className="size-12 rounded-2xl bg-brand/10 border border-brand/20 text-brand flex items-center justify-center mx-auto">
              <Sparkles className="size-6 text-brand" />
            </div>

            <div className="text-center space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-brand font-bold">
                Tarjeta de Lealtad Digital
              </span>
              <h2 className="text-xl font-black text-foreground tracking-tight">
                {authMode === "register" ? `¡Bienvenido a ${venue}!` : "Recupera tu tarjeta"}
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {authMode === "register" ? (
                  <>
                    Regístrate en 10 segundos para ganar:{" "}
                    <span className="font-semibold text-foreground">{reward}</span>.
                  </>
                ) : (
                  "Ingresa tu número de WhatsApp para restaurar tus sellos sin perder tu progreso."
                )}
              </p>
            </div>

            {/* Selector Registro vs Recuperar */}
            <div className="grid grid-cols-2 rounded-xl border border-hairline bg-obsidian p-1 text-xs font-mono">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setRegisterError("");
                }}
                className={cn(
                  "rounded-lg py-1.5 transition-colors",
                  authMode === "register"
                    ? "bg-brand text-brand-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Soy nuevo
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("recover");
                  setRegisterError("");
                }}
                className={cn(
                  "rounded-lg py-1.5 transition-colors",
                  authMode === "recover"
                    ? "bg-brand text-brand-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Ya tengo tarjeta
              </button>
            </div>

            {authMode === "register" ? (
              <form onSubmit={handleRegister} className="space-y-3 pt-1">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
                    <User className="size-3" /> Tu Nombre Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={inputName}
                    onChange={(e) => setInputName(e.target.value)}
                    placeholder="Ej. Juan Pérez"
                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-sm text-foreground outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
                    <Phone className="size-3" /> WhatsApp / Teléfono
                  </label>
                  <input
                    type="tel"
                    required
                    value={inputPhone}
                    onChange={(e) => setInputPhone(e.target.value)}
                    placeholder="Ej. 55 1234 5678"
                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-sm text-foreground outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
                    <Cake className="size-3" /> Cumpleaños (Opcional · para regalo)
                  </label>
                  <input
                    type="date"
                    value={inputBirthday}
                    onChange={(e) => setInputBirthday(e.target.value)}
                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-sm text-foreground outline-none focus:border-brand"
                  />
                </div>

                {registerError && (
                  <p className="text-xs text-rose-500 font-medium">{registerError}</p>
                )}

                <Button
                  type="submit"
                  disabled={registering}
                  className="w-full bg-brand hover:bg-brand/90 text-brand-foreground font-bold text-sm h-11 rounded-xl shadow-lg mt-1"
                >
                  {registering ? "Creando tarjeta..." : "Obtener mi Tarjeta de Sellos"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleRecover} className="space-y-3 pt-1">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
                    <Phone className="size-3" /> WhatsApp / Teléfono registrado
                  </label>
                  <input
                    type="tel"
                    required
                    value={inputPhone}
                    onChange={(e) => setInputPhone(e.target.value)}
                    placeholder="Ej. 55 1234 5678"
                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-sm text-foreground outline-none focus:border-brand"
                  />
                </div>

                {registerError && (
                  <p className="text-xs text-rose-500 font-medium">{registerError}</p>
                )}

                <Button
                  type="submit"
                  disabled={registering}
                  className="w-full bg-brand hover:bg-brand/90 text-brand-foreground font-bold text-sm h-11 rounded-xl shadow-lg"
                >
                  {registering ? "Buscando..." : "Recuperar mis sellos"}
                </Button>
              </form>
            )}
          </div>
        </div>
      )}

      <AddToHomeSheet open={sheet} onOpenChange={setSheet} />
      <ReviewModal
        open={review}
        onOpenChange={setReview}
        venue={venue}
        reward={reward}
        placeId={placeId}
        onReviewClick={() => trackReviewClick(activeBizId)}
      />
    </div>
  );
}
