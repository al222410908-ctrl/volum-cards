import { useNow } from "@/hooks/use-now";
import { useVolum } from "@/lib/store";
import { totpSecondsLeft } from "@/lib/totp";

export function TelemetryTicker() {
  const now = useNow();
  const { txns, preset } = useVolum();
  const latency = now ? 18 + (Math.floor(now / 1000) % 9) : 22;
  const items = [
    ["LATENCIA", `${latency}ms`],
    ["TOTP", now ? `ACTIVO · ${String(totpSecondsLeft(now)).padStart(2, "0")}s` : "ACTIVO"],
    ["PWA", "STANDALONE"],
    ["GOOGLE WALLET", "API OK"],
    ["GIRO", preset.short.toUpperCase()],
    ["TX TURNO", String(txns.length).padStart(3, "0")],
    ["REGIÓN", "MX-CENTRAL"],
    ["CIFRADO", "AES-256"],
  ];
  const row = (
    <div className="flex shrink-0 items-center gap-8 pr-8">
      {items.map(([k, v]) => (
        <span key={k} className="flex items-center gap-2 whitespace-nowrap">
          <span className="size-1 rounded-full bg-stamp" />
          <span className="label-mono">{k}</span>
          <span className="font-mono text-[10.5px] text-foreground">{v}</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="overflow-hidden border-b border-hairline bg-obsidian py-2" aria-label="Telemetría">
      <div className="flex w-max animate-ticker">
        {row}
        {row}
      </div>
    </div>
  );
}
