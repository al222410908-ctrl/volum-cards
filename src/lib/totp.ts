export const TOTP_WINDOW_S = 60;

/** Deterministic 6-digit rotating code (FNV-1a) for the demo pass QR. */
export function totpCode(secret: string, nowMs: number) {
  const step = Math.floor(nowMs / 1000 / TOTP_WINDOW_S);
  const input = `${secret}:${step}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return String(h % 1_000_000).padStart(6, "0");
}

export function totpSecondsLeft(nowMs: number) {
  return TOTP_WINDOW_S - (Math.floor(nowMs / 1000) % TOTP_WINDOW_S);
}
