import { Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const COLS: Record<number, string> = {
  5: "grid-cols-5",
  6: "grid-cols-3",
  8: "grid-cols-4",
  10: "grid-cols-5",
};

export function StampGrid({
  goal,
  stamps,
  icon: Icon,
  impactKey,
  size = "md",
}: {
  goal: number;
  stamps: number;
  icon: LucideIcon;
  /** Changes when a new stamp lands, to replay the impact animation. */
  impactKey?: number | undefined;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn("grid gap-2.5", COLS[goal] ?? "grid-cols-5", size === "sm" && "gap-1.5")}>
      {Array.from({ length: goal }, (_, i) => {
        const filled = i < stamps;
        const latest = i === stamps - 1;
        return (
          <div
            key={i}
            data-stamp={filled ? "filled" : "empty"}
            className={cn(
              "relative grid aspect-square place-items-center rounded-full",
              filled ? "bg-brand text-brand-foreground" : "die-cut text-muted-foreground/40",
              size === "sm" && "rounded-md",
            )}
          >
            {filled ? (
              <span
                key={latest ? `impact-${impactKey}` : "static"}
                className={cn("grid place-items-center", latest && impactKey && "animate-stamp-impact")}
              >
                <Icon className={size === "sm" ? "size-3" : "size-[42%] min-w-4"} strokeWidth={2.2} />
              </span>
            ) : (
              <span className="num text-[10px]">{String(i + 1).padStart(2, "0")}</span>
            )}
            {filled && size === "md" && (
              <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-stamp text-stamp-foreground ring-2 ring-graphite">
                <Check className="size-2.5" strokeWidth={3.5} />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
