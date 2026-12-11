import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck } from "lucide-react";

import { useNow } from "@/hooks/use-now";
import { TOTP_WINDOW_S, totpCode, totpSecondsLeft } from "@/lib/totp";

export function PassQR({ serial, customerId }: { serial: string; customerId?: string }) {
  const now = useNow();
  const code = now ? totpCode(serial, now) : "······";
  const left = now ? totpSecondsLeft(now) : TOTP_WINDOW_S;
  const clock = now
    ? new Date(now).toLocaleTimeString("es-MX", { hour12: false })
    : "--:--:--";

  return (
    <div className="flex items-stretch gap-4">
      <div className="rounded-lg bg-white p-2.5 text-black border border-hairline shadow-xs">
        <QRCodeSVG
          value={`stamply://pass/${serial}?cid=${encodeURIComponent(customerId || "")}&totp=${code}`}
          size={108}
          bgColor="#ffffff"
          fgColor="#000000"
          level="M"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <div className="label-mono flex items-center gap-1.5">
            <ShieldCheck className="size-3 text-stamp" /> TOTP rotativo
          </div>
          <div className="num mt-1.5 text-2xl font-semibold tracking-[0.12em]">
            {code.slice(0, 3)} {code.slice(3)}
          </div>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <span className="num text-xs text-muted-foreground">{clock}</span>
            <span className="num text-xs text-foreground">{String(left).padStart(2, "0")}s</span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-obsidian">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear"
              style={{ width: `${(left / TOTP_WINDOW_S) * 100}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
            Las capturas de pantalla no sirven: el código cambia cada 60 s.
          </p>
        </div>
      </div>
    </div>
  );
}
