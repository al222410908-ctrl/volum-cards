import { createFileRoute } from "@tanstack/react-router";
import { Apple, Gift, Plus, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AddToHomeSheet } from "@/components/volum/AddToHomeSheet";
import { PassQR } from "@/components/volum/PassQR";
import { ReviewModal } from "@/components/volum/ReviewModal";
import { TopBar } from "@/components/volum/TopBar";
import { WalletPass } from "@/components/volum/WalletPass";
import { fireRewardConfetti } from "@/lib/confetti";
import { isComplete } from "@/lib/loyalty";
import { sfx } from "@/lib/sound";
import { HERO_CUSTOMER_ID, customerById, passSerial, useVolum } from "@/lib/store";

export const Route = createFileRoute("/card")({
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
  const { preset, rules, balanceOf, bizId, stamp, redeemReward } = useVolum();
  const customer = customerById(HERO_CUSTOMER_ID)!;
  const balance = balanceOf(HERO_CUSTOMER_ID);
  const serial = passSerial(bizId, customer.id);
  const complete = isComplete(balance.stamps, rules.goal);

  const [impactKey, setImpactKey] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [review, setReview] = useState(false);

  const onStamp = () => {
    const res = stamp(customer.id, "card");
    if (res.ok) {
      sfx.stamp();
      setImpactKey(Date.now());
      if (isComplete(res.balance.stamps, rules.goal)) {
        setTimeout(() => sfx.reward(), 260);
        toast.success("¡Meta completada!", { description: `Ya puedes canjear: ${rules.reward}` });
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

  return (
    <div className="min-h-screen hairline-grid">
      <TopBar />
      <main className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-16 pt-8">
        <span className="label-mono mb-4">Vista del cliente · PWA</span>

        <WalletPass
          preset={preset}
          rules={rules}
          customer={customer}
          stamps={balance.stamps}
          serial={serial}
          impactKey={impactKey}
          footer={<PassQR serial={serial} />}
        />

        <div className="mt-5 grid w-full max-w-[380px] gap-2.5">
          {complete ? (
            <Button variant="redeem" size="xl" onClick={onRedeem}>
              <Gift className="!size-5" /> Canjear premio
            </Button>
          ) : (
            <Button variant="hairline" size="xl" onClick={onStamp}>
              <Plus className="!size-5" /> +1 Sello
              <span className="label-mono ml-1">demo</span>
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="plate" size="lg" onClick={() => setSheet(true)}>
              <Apple /> Guardar en iPhone
            </Button>
            <Button
              variant="hairline"
              size="lg"
              onClick={() =>
                toast("Google Wallet", {
                  description: "Se activa al conectar tu cuenta de emisor de Google Wallet.",
                })
              }
            >
              <Wallet /> Google Wallet
            </Button>
          </div>
          <p className="mt-1 text-center text-xs text-muted-foreground">
            Faltan{" "}
            <span className="num text-foreground">{Math.max(0, rules.goal - balance.stamps)}</span>{" "}
            {rules.unitPlural.toLowerCase()} para tu {rules.reward.toLowerCase()}.
          </p>
        </div>
      </main>

      <AddToHomeSheet open={sheet} onOpenChange={setSheet} />
      <ReviewModal
        open={review}
        onOpenChange={setReview}
        venue={rules.venue}
        reward={rules.reward}
        placeId={rules.placeId}
      />
    </div>
  );
}
