import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 32" className={cn("h-7 w-8 shrink-0", className)} aria-hidden>
      {/* Back tilted loyalty card */}
      <rect
        x="2.5"
        y="4.5"
        width="24"
        height="16.5"
        rx="3.5"
        transform="rotate(-11 14.5 12.75)"
        className="fill-foreground/85"
      />
      {/* Front horizontal loyalty card with clean cutout stroke */}
      <rect
        x="7.5"
        y="10.5"
        width="26"
        height="17.5"
        rx="3.5"
        className="fill-foreground stroke-background"
        strokeWidth="1.8"
      />
      {/* Warm amber stamp dot */}
      <circle cx="21.2" cy="19.25" r="2.7" fill="#D97706" />
      {/* Contactless wave arcs */}
      <path
        d="M25.4 16.4 A4.2 4.2 0 0 1 25.4 22.1"
        fill="none"
        stroke="#D97706"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M28.1 14.6 A6.8 6.8 0 0 1 28.1 23.9"
        fill="none"
        stroke="#D97706"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark />
      <span className="display text-[18px] leading-none tracking-tight">
        Volum <span className="text-[#D97706]">Stamply</span>
      </span>
    </span>
  );
}
