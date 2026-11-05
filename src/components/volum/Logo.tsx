import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <rect x="1.5" y="5.5" width="22" height="26" rx="4" className="fill-graphite-2 stroke-hairline" />
      <rect x="8.5" y="0.5" width="22" height="26" rx="4" className="fill-foreground" />
      <path d="M13.5 8.5 L19.5 19 L25.5 8.5" className="fill-none stroke-brand" strokeWidth="3" strokeLinecap="square" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="display text-[19px] leading-none">
        Volum<span className="text-brand">Cards</span>
      </span>
    </span>
  );
}
