import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/volum/admin-bits";
import { WalletPass } from "@/components/volum/WalletPass";
import { STAMP_GOAL_OPTIONS } from "@/lib/businesses";
import { HERO_CUSTOMER_ID, customerById, passSerial, useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/reglas")({
  head: () => ({
    meta: [
      { title: "Reglas de lealtad — Panel VolumCards" },
      { name: "description", content: "Define nombre del negocio, meta de sellos, unidad y premio." },
      { property: "og:title", content: "Reglas de lealtad — Panel VolumCards" },
      { property: "og:description", content: "Diseña tu programa de sellos en segundos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RulesPage,
});

const inputCls =
  "h-11 w-full rounded-lg border border-hairline bg-obsidian px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="grid gap-2">
      <span className="label-mono">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

function RulesPage() {
  const { rules, updateRules, preset, balanceOf, bizId, resetDemo } = useVolum();
  const hero = customerById(HERO_CUSTOMER_ID)!;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        kicker={preset.category}
        title="Reglas de lealtad"
        aside={
          <Button
            variant="hairline"
            size="sm"
            onClick={() => {
              resetDemo();
              toast("Datos de demostración restaurados");
            }}
          >
            <RotateCcw /> Restaurar demo
          </Button>
        }
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_400px]">
        <form className="surface grid gap-6 rounded-2xl p-6" onSubmit={(e) => e.preventDefault()}>
          <Field label="Nombre del negocio">
            <input className={inputCls} value={rules.venue} onChange={(e) => updateRules({ venue: e.target.value })} />
          </Field>

          <div className="grid gap-2">
            <span className="label-mono">Meta de sellos</span>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Meta de sellos">
              {STAMP_GOAL_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={rules.goal === g}
                  onClick={() => updateRules({ goal: g })}
                  className={cn(
                    "press num h-14 rounded-lg border text-2xl font-semibold",
                    rules.goal === g
                      ? "border-brand bg-brand text-brand-foreground"
                      : "border-hairline bg-obsidian text-muted-foreground hover:text-foreground",
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
            <span className="text-xs text-muted-foreground">
              Si bajas la meta, los balances que la superen se ajustan al nuevo tope.
            </span>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Unidad de sello (singular)">
              <input className={inputCls} value={rules.unit} onChange={(e) => updateRules({ unit: e.target.value })} />
            </Field>
            <Field label="Unidad de sello (plural)">
              <input className={inputCls} value={rules.unitPlural} onChange={(e) => updateRules({ unitPlural: e.target.value })} />
            </Field>
          </div>

          <Field label="Premio al completar">
            <input className={inputCls} value={rules.reward} onChange={(e) => updateRules({ reward: e.target.value })} />
          </Field>

          <Field label="Google Maps Place ID" hint="Lo usa el acelerador de reseñas al canjear un premio.">
            <input className={cn(inputCls, "font-mono")} value={rules.placeId} onChange={(e) => updateRules({ placeId: e.target.value })} />
          </Field>
        </form>

        <div className="lg:sticky lg:top-8 lg:self-start">
          <span className="label-mono">Vista previa en vivo</span>
          <WalletPass
            className="mt-3"
            preset={preset}
            rules={rules}
            customer={hero}
            stamps={balanceOf(HERO_CUSTOMER_ID).stamps}
            serial={passSerial(bizId, hero.id)}
          />
        </div>
      </div>
    </div>
  );
}
