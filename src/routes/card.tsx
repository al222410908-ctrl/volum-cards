import { createFileRoute } from "@tanstack/react-router";
import {
  Apple,
  CheckCircle2,
  Download,
  Gift,
  MapPin,
  MessageCircle,
  Plus,
  QrCode,
  Share2,
  Sparkles,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AddToHomeSheet } from "@/components/volum/AddToHomeSheet";
import { PassQR } from "@/components/volum/PassQR";
import { ReviewModal } from "@/components/volum/ReviewModal";
import { WalletPass } from "@/components/volum/WalletPass";
import { fireRewardConfetti } from "@/lib/confetti";
import { isComplete } from "@/lib/loyalty";
import { sfx } from "@/lib/sound";
import { ThemeToggle } from "@/lib/theme";
import {
  HERO_CUSTOMER_ID,
  customerById,
  getWhatsAppLoyaltyUrl,
  passSerial,
  useVolum,
} from "@/lib/store";

export const Route = createFileRoute("/card")({
  validateSearch: (search: Record<string, unknown>) => ({
    bizId: typeof search.bizId === "string" ? search.bizId : undefined,
    customerId: typeof search.customerId === "string" ? search.customerId : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Mi tarjeta de lealtad — VolumCards" },
      { name: "description", content: "Tu tarjeta digital de sellos con QR rotativo. Guárdala en tu iPhone o en Google Wallet." },
      { property: "og:title", content: "Mi tarjeta de lealtad — VolumCards" },
      { property: "og:description", content: "Junta sellos, canjea premios y lleva tu tarjeta siempre contigo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CardPage,
});

function CardPage() {
  const { bizId: searchBizId, customerId: searchCustomerId } = Route.useSearch();
  const { preset, rules, balanceOf, bizId, setBiz, stamp, redeemReward } = useVolum();

  // Si se abrió desde un QR con un comercio específico (ej: TACOS LOS HEWRMANOS)
  useEffect(() => {
    if (searchBizId && searchBizId !== bizId) {
      setBiz(searchBizId);
    }
  }, [searchBizId, bizId, setBiz]);

  const activeBizId = searchBizId || bizId;
  const activeCustomerId = searchCustomerId || HERO_CUSTOMER_ID;
  const customer = customerById(activeCustomerId);
  const balance = balanceOf(activeCustomerId);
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

  // Modales de Wallet nativo
  const [appleWalletOpen, setAppleWalletOpen] = useState(false);
  const [googleWalletOpen, setGoogleWalletOpen] = useState(false);

  const onStamp = () => {
    const res = stamp(customer.id, "card");
    if (res.ok) {
      sfx.stamp();
      setImpactKey(Date.now());
      if (isComplete(res.balance.stamps, goal)) {
        setTimeout(() => sfx.reward(), 260);
        toast.success("¡Meta completada!", { description: `Ya puedes canjear: ${reward}` });
      }
    }
  };

  const onRedeem = () => {
    const res = redeemReward(customer.id, "card");
    if (res.ok) {
      sfx.reward();
      fireRewardConfetti();
      setTimeout(() => setReview(true), 700);
    }
  };

  const downloadApplePass = () => {
    const url = `/api/wallet/apple-pass?bizId=${activeBizId}&customerId=${customer.id}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = `Pass-${venue.replace(/\s+/g, "-")}.json`;
    a.click();
    toast.success("Pase de Apple Wallet generado");
  };

  const downloadGooglePass = () => {
    const url = `/api/wallet/google-pass?bizId=${activeBizId}&customerId=${customer.id}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = `Google-Pass-${venue.replace(/\s+/g, "-")}.json`;
    a.click();
    toast.success("Pase digital descargado (.json)");
  };

  return (
    <div className="min-h-screen">
      {/* Cabecera exclusiva para el cliente (limpia, sin botones de admin ni giros) */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground font-black text-xs">
              VC
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-bold text-xs tracking-tight text-foreground truncate max-w-[200px]">
                {venue}
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">
                Tarjeta de Fidelidad Digital
              </span>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pb-20 pt-6">
        <WalletPass
          preset={preset}
          rules={rules}
          stamps={balance.stamps}
          customer={customer}
          serial={serial}
          impactKey={impactKey}
        />

        {/* Dynamic rotating QR code */}
        <div className="mt-4">
          <PassQR serial={serial} />
        </div>

        {/* Botones Nativos de Wallet */}
        <div className="surface mt-4 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="label-mono">Guardar en tu Teléfono</span>
            <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="size-3" /> Sin descargar app
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Apple Wallet Button */}
            <button
              type="button"
              onClick={() => setAppleWalletOpen(true)}
              className="flex items-center justify-center gap-2 h-11 px-3 rounded-xl bg-black border border-white/20 text-white font-medium text-xs hover:bg-neutral-900 active:scale-98 transition-all shadow-md"
            >
              <Apple className="size-4" />
              <span>Apple Wallet</span>
            </button>

            {/* Google Wallet Button */}
            <button
              type="button"
              onClick={() => setGoogleWalletOpen(true)}
              className="flex items-center justify-center gap-2 h-11 px-3 rounded-xl bg-white border border-slate-300 text-slate-900 font-semibold text-xs hover:bg-slate-50 active:scale-98 transition-all shadow-md"
            >
              <Wallet className="size-4 text-blue-600" />
              <span>Google Wallet</span>
            </button>
          </div>

          {/* Demo controls to test the flow */}
          <div className="pt-2 border-t border-hairline space-y-2">
            <div className="flex items-center justify-between">
              <span className="label-mono">Acciones de demo</span>
              <span className="label-mono">Pase {customer.id}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="brand" size="lg" onClick={onStamp} disabled={complete}>
                <Plus /> +1 Sello
              </Button>
              <Button variant="redeem" size="lg" onClick={onRedeem} disabled={!complete}>
                <Gift /> Canjear
              </Button>
            </div>

            <div className="mt-2">
              <Button
                variant="hairline"
                size="default"
                className="w-full text-xs"
                onClick={() => setSheet(true)}
              >
                <Smartphone className="size-3.5 mr-1" /> Instalar en Pantalla de Inicio (PWA)
              </Button>
            </div>

            <p className="mt-1 text-center text-xs text-muted-foreground">
              Faltan{" "}
              <span className="num text-foreground">{Math.max(0, goal - balance.stamps)}</span>{" "}
              {unitPlural.toLowerCase()} para tu {reward.toLowerCase()}.
            </p>
          </div>
        </div>
      </main>

      {/* MODAL APPLE WALLET (.pkpass) */}
      {appleWalletOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl border border-white/20 bg-neutral-950 p-6 text-white space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setAppleWalletOpen(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white"
            >
              <X className="size-4" />
            </button>

            {/* Tarjeta con estilo Apple Wallet */}
            <div className="rounded-2xl border border-neutral-700 bg-neutral-900 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <Apple className="size-4 text-white" />
                  <span className="text-xs font-bold tracking-tight">{venue}</span>
                </div>
                <span className="text-[10px] font-mono uppercase text-amber-400 font-bold">
                  {balance.stamps} / {goal} {unitPlural}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] uppercase font-mono text-neutral-400">Próximo Premio</span>
                <p className="text-sm font-black text-white">{reward}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-neutral-800 text-xs">
                <div>
                  <span className="text-[9px] uppercase font-mono text-neutral-400 block">Titular</span>
                  <span className="font-semibold text-white">{customer.name}</span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase font-mono text-neutral-400 block">Serial</span>
                  <span className="font-mono text-[10px] text-neutral-300">{serial}</span>
                </div>
              </div>
            </div>

            {/* Geofence notice */}
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-neutral-300 space-y-1">
              <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-[11px]">
                <MapPin className="size-3.5" />
                <span>Notificación en pantalla de bloqueo:</span>
              </div>
              <p className="text-[11px] leading-relaxed text-neutral-300">
                Al acercarte a {venue}, tu iPhone te mostrará tu tarjeta de sellos automáticamente sin necesidad de abrir el navegador.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <Button
                type="button"
                onClick={downloadApplePass}
                className="w-full bg-white text-black hover:bg-neutral-200 font-semibold text-xs"
              >
                <Download className="size-3.5 mr-1.5" /> Descargar Pase Apple Wallet (.pkpass)
              </Button>

              <button
                type="button"
                onClick={() => {
                  const url = getWhatsAppLoyaltyUrl({
                    phone: customer.phone,
                    customerName: customer.name,
                    venue,
                    stamps: balance.stamps,
                    goal,
                    reward,
                    unitPlural,
                  });
                  window.open(url, "_blank");
                }}
                className="w-full h-9 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="size-3.5" />
                <span>Enviar acceso a mi WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL GOOGLE WALLET */}
      {googleWalletOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl border border-hairline bg-card p-6 text-foreground space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setGoogleWalletOpen(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>

            <div className="flex items-center gap-2">
              <Wallet className="size-5 text-blue-600" />
              <h3 className="text-base font-bold text-foreground">Google Wallet</h3>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-700 text-white space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">{venue}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-semibold">
                  Google Pay
                </span>
              </div>
              <div className="text-2xl font-black text-amber-400">
                {balance.stamps} / {goal}
                <span className="text-xs font-normal text-neutral-300 ml-1.5">{unitPlural}</span>
              </div>
              <p className="text-xs text-neutral-300 font-medium">Premio: {reward}</p>
            </div>

            <p className="text-xs text-muted-foreground">
              Guarda tu tarjeta en tu Android para acceder en 1 toque directo desde tu pantalla de inicio o en tu WhatsApp.
            </p>

            <div className="space-y-2 pt-1">
              <Button
                type="button"
                onClick={() => {
                  setGoogleWalletOpen(false);
                  setSheet(true);
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md"
              >
                <Smartphone className="size-3.5 mr-1.5" /> Agregar a Pantalla de Inicio (Recomendado)
              </Button>

              <button
                type="button"
                onClick={() => {
                  const url = getWhatsAppLoyaltyUrl({
                    phone: customer.phone,
                    customerName: customer.name,
                    venue,
                    stamps: balance.stamps,
                    goal,
                    reward,
                    unitPlural,
                  });
                  window.open(url, "_blank");
                }}
                className="w-full h-9 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="size-3.5" />
                <span>Guardar acceso en mi WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={downloadGooglePass}
                className="w-full h-8 rounded-lg border border-hairline bg-card hover:bg-accent text-muted-foreground text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
              >
                <Download className="size-3 mr-1" /> Descargar Pase Digital (.json)
              </button>
            </div>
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
      />
    </div>
  );
}
