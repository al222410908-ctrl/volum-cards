/** Pure loyalty rules shared by the card, POS terminal and admin panel. */

export const STAMP_COOLDOWN_MS = 10_000;

export interface Balance {
  stamps: number;
  redeemed: number;
  lastVisit: number;
  lastStampAt: number;
}

export function isComplete(stamps: number, goal: number) {
  return stamps >= goal;
}

/** Cooldown remaining (ms) before the same customer can receive another stamp. */
export function cooldownLeft(lastStampAt: number, now: number) {
  if (!lastStampAt) return 0;
  return Math.max(0, STAMP_COOLDOWN_MS - (now - lastStampAt));
}

export type StampResult =
  | { ok: true; balance: Balance }
  | { ok: false; reason: "full" | "cooldown" };

/** Adds one stamp. Never exceeds the goal. Optionally enforces the anti-fraud cooldown. */
export function addStamp(
  b: Balance,
  goal: number,
  now: number,
  opts: { enforceCooldown?: boolean } = {},
): StampResult {
  if (isComplete(b.stamps, goal)) return { ok: false, reason: "full" };
  if (opts.enforceCooldown && cooldownLeft(b.lastStampAt, now) > 0)
    return { ok: false, reason: "cooldown" };
  return {
    ok: true,
    balance: { ...b, stamps: b.stamps + 1, lastVisit: now, lastStampAt: now },
  };
}

export type RedeemResult = { ok: true; balance: Balance } | { ok: false; reason: "incomplete" };

/** Redeeming is only allowed once the goal is reached; it resets the card. */
export function redeem(b: Balance, goal: number, now: number): RedeemResult {
  if (!isComplete(b.stamps, goal)) return { ok: false, reason: "incomplete" };
  return { ok: true, balance: { ...b, stamps: 0, redeemed: b.redeemed + 1, lastVisit: now } };
}

/** When the goal is lowered in Reglas, balances are clamped to the new goal. */
export function clampToGoal(stamps: number, goal: number) {
  return Math.min(Math.max(0, stamps), goal);
}
