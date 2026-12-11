import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <rect x="1.5" y="5.5" width="22" height="26" rx="4" className="fill-graphite-2 stroke-hairline" />
      <rect x="8.5" y="0.5" width="22" height="26" rx="4" className="fill-foreground" />
      <circle cx="19.5" cy="13.5" r="5" className="fill-none stroke-brand" strokeWidth="2.8" />
      <path d="M17.2 13.5 L18.9 15.2 L22.2 11.8" className="fill-none stroke-brand" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="display text-[19px] leading-none">
        Stamp<span className="text-brand">ly</span>
      </span>
    </span>
  );
}
