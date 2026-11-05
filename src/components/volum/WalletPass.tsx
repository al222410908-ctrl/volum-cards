import { Wifi } from "lucide-react";
import type { ReactNode } from "react";

import type { BusinessPreset } from "@/lib/businesses";
import type { Customer, Rules } from "@/lib/store";
import { cn } from "@/lib/utils";

import { StampGrid } from "./StampGrid";

export function WalletPass({
  preset,
  rules,
  customer,
  stamps,
  serial,
  impactKey,
  footer,
  className,
}: {
  preset: BusinessPreset;
  rules: Rules;
  customer: Customer;
  stamps: number;
  serial: string;
  impactKey?: number | undefined;
  footer?: ReactNode;
  className?: string | undefined;
}) {
  const Icon = preset.icon;
  return (
    <article className={cn("pass relative w-full max-w-[380px] overflow-hidden rounded-[22px]", className)}>
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-5">
        <span className="grid size-10 place-items-center rounded-xl bg-brand text-brand-foreground">
          <Icon className="size-5" strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="label-mono truncate">{preset.category}</div>
          <div className="display truncate text-xl">{rules.venue}</div>
        </div>
        <Wifi className="size-5 rotate-90 text-muted-foreground" aria-label="Contactless NFC" />
      </div>

      {/* Holder row */}
      <div className="mt-5 flex items-end justify-between gap-3 border-y border-hairline px-5 py-4">
        <div className="min-w-0">
          <div className="label-mono">Titular</div>
          <div className="mt-1 truncate text-[15px] font-semibold">{customer.name}</div>
          <div className="mt-1 inline-flex items-center gap-1.5 rounded-sm border border-gold/40 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-gold">
            Nivel {customer.tier}
          </div>
        </div>
        <div className="text-right">
          <div className="label-mono">{rules.unitPlural}</div>
          <div className="num mt-1 text-4xl font-semibold leading-none">
            {String(stamps).padStart(2, "0")}
            <span className="text-lg text-muted-foreground">/{String(rules.goal).padStart(2, "0")}</span>
          </div>
        </div>
      </div>

      {/* Stamp grid */}
      <div className="px-5 pt-5">
        <StampGrid goal={rules.goal} stamps={stamps} icon={Icon} impactKey={impactKey} />
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="label-mono">Premio</span>
          <span className="truncate text-sm font-medium">{rules.reward}</span>
        </div>
      </div>

      {/* Perforation */}
      <div className="relative my-5 h-px">
        <div className="absolute inset-x-5 top-0 border-t border-dashed border-hairline" />
        <span className="absolute -left-3 -top-3 size-6 rounded-full border border-hairline bg-background" />
        <span className="absolute -right-3 -top-3 size-6 rounded-full border border-hairline bg-background" />
      </div>

      <div className="px-5 pb-5">{footer}</div>

      <div className="flex items-center justify-between border-t border-hairline px-5 py-2.5">
        <span className="label-mono">{serial}</span>
        <span className="label-mono">VolumCards</span>
      </div>
    </article>
  );
}
