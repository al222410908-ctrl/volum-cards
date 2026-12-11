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
  | { ok: true; balance: Balance; added: number; unlockedMilestone?: boolean }
  | { ok: false; reason: "full" | "cooldown" };

/** Adds `count` stamps (default 1, e.g. 2 on double-stamp days). Never exceeds the goal. */
export function addStamp(
  b: Balance,
  goal: number,
  now: number,
  opts: { enforceCooldown?: boolean; count?: number; milestoneAt?: number } = {},
): StampResult {
  if (isComplete(b.stamps, goal)) return { ok: false, reason: "full" };
  if (opts.enforceCooldown && cooldownLeft(b.lastStampAt, now) > 0)
    return { ok: false, reason: "cooldown" };
  const requested = Math.max(1, Math.floor(opts.count ?? 1));
  const nextStamps = Math.min(goal, b.stamps + requested);
  const added = nextStamps - b.stamps;
  const milestoneAt = opts.milestoneAt ?? 0;
  const unlockedMilestone =
    milestoneAt > 0 && milestoneAt < goal && b.stamps < milestoneAt && nextStamps >= milestoneAt;
  return {
    ok: true,
    added,
    unlockedMilestone,
    balance: { ...b, stamps: nextStamps, lastVisit: now, lastStampAt: now },
  };
}

/** Checks whether `now` falls on one of the configured double-stamp weekdays (0=Sun..6=Sat). */
export function isDoubleStampDay(doubleStampDays: number[] | undefined, now: number): boolean {
  if (!doubleStampDays || doubleStampDays.length === 0) return false;
  const day = new Date(now).getDay();
  return doubleStampDays.includes(day);
}

/** Creates an initial balance for a newly registered customer, including optional welcome stamps. */
export function createWelcomeBalance(welcomeStamps: number | undefined, goal: number, now: number): Balance {
  const initial = clampToGoal(Math.max(0, Math.floor(welcomeStamps ?? 0)), Math.max(0, goal - 1));
  return {
    stamps: initial,
    redeemed: 0,
    lastVisit: now,
    lastStampAt: 0,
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
