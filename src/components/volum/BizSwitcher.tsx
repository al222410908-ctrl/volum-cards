import { Check, ChevronsUpDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BIZ_ORDER, BUSINESSES } from "@/lib/businesses";
import { useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export function BizSwitcher({ className, full }: { className?: string; full?: boolean }) {
  const { bizId, setBiz, preset, rules } = useVolum();
  const Icon = preset.icon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "press flex h-9 items-center gap-2 rounded-lg border border-hairline bg-graphite pl-1.5 pr-2.5 text-sm rim hover:bg-graphite-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
          full && "h-11 w-full",
          className,
        )}
        aria-label="Cambiar giro de negocio"
      >
        <span className="grid size-6 place-items-center rounded-md bg-brand text-brand-foreground">
          <Icon className="size-3.5" />
        </span>
        <span className="flex min-w-0 flex-col items-start leading-tight">
          <span className="truncate font-semibold">{full ? rules.venue : preset.short}</span>
          {full && <span className="label-mono truncate !text-[9.5px]">{preset.category}</span>}
        </span>
        <ChevronsUpDown className="ml-auto size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 border-hairline bg-graphite p-1.5">
        <DropdownMenuLabel className="label-mono px-2 py-1.5">Giro de negocio</DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-hairline" />
        {BIZ_ORDER.map((id) => {
          const b = BUSINESSES[id];
          const I = b.icon;
          const active = id === bizId;
          return (
            <DropdownMenuItem
              key={id}
              onSelect={() => setBiz(id)}
              data-biz-option={id}
              className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 focus:bg-graphite-2"
            >
              <I className="size-4 text-muted-foreground" />
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-medium">{b.category}</span>
                <span className="text-xs text-muted-foreground">
                  {b.unitPlural} · {b.reward}
                </span>
              </span>
              {active && <Check className="ml-auto size-4 text-brand" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Horizontal segmented rail of all six industries (hub page). */
export function BizRail() {
  const { bizId, setBiz } = useVolum();
  return (
    <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {BIZ_ORDER.map((id) => {
        const b = BUSINESSES[id];
        const I = b.icon;
        const active = id === bizId;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setBiz(id)}
            aria-pressed={active}
            className={cn(
              "press flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm",
              active
                ? "border-brand/60 bg-brand text-brand-foreground font-semibold"
                : "border-hairline bg-graphite text-muted-foreground rim hover:text-foreground",
            )}
          >
            <I className="size-4" />
            {b.short}
          </button>
        );
      })}
    </div>
  );
}
