import { describe, expect, it } from "vitest";

import { STAMP_GOAL_OPTIONS } from "@/lib/businesses";
import {
  addStamp,
  clampToGoal,
  cooldownLeft,
  createWelcomeBalance,
  isDoubleStampDay,
  redeem,
  type Balance,
} from "@/lib/loyalty";
import { TOTP_WINDOW_S, totpCode, totpSecondsLeft, verifyTotpCode } from "@/lib/totp";

const b = (stamps: number, lastStampAt = 0): Balance => ({
  stamps,
  redeemed: 0,
  lastVisit: 0,
  lastStampAt,
});

describe("loyalty rules", () => {
  it("stamp goal can only be 5, 6, 8 or 10", () => {
    expect([...STAMP_GOAL_OPTIONS]).toEqual([5, 6, 8, 10]);
  });

  it("POS blocks a second stamp for the same customer within 10 seconds", () => {
    const first = addStamp(b(2), 8, 1_000_000, { enforceCooldown: true });
    expect(first.ok).toBe(true);
    const again = addStamp(b(3, 1_000_000), 8, 1_009_999, { enforceCooldown: true });
    expect(again).toEqual({ ok: false, reason: "cooldown" });
    expect(cooldownLeft(1_000_000, 1_004_000)).toBe(6_000);
    expect(addStamp(b(3, 1_000_000), 8, 1_010_000, { enforceCooldown: true }).ok).toBe(true);
  });

  it("never stamps past the goal", () => {
    expect(addStamp(b(8), 8, 1)).toEqual({ ok: false, reason: "full" });
  });

  it("supports double-stamp days capped at the goal and detects mid-card milestones", () => {
    const res = addStamp(b(3), 8, 1, { count: 2, milestoneAt: 4 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.balance.stamps).toBe(5);
      expect(res.added).toBe(2);
      expect(res.unlockedMilestone).toBe(true);
    }

    const capped = addStamp(b(7), 8, 1, { count: 2 });
    expect(capped.ok).toBe(true);
    if (capped.ok) {
      expect(capped.balance.stamps).toBe(8);
      expect(capped.added).toBe(1);
    }
  });

  it("evaluates double-stamp weekdays and welcome stamps safely", () => {
    // 2026-12-08 is a Tuesday (day 2)
    const tuesday = new Date(2026, 11, 8, 12, 0, 0).getTime();
    expect(isDoubleStampDay([2, 4], tuesday)).toBe(true);
    expect(isDoubleStampDay([1, 3], tuesday)).toBe(false);

    const welcome = createWelcomeBalance(2, 8, tuesday);
    expect(welcome.stamps).toBe(2);
    // Welcome stamps never auto-complete the card on signup
    expect(createWelcomeBalance(10, 5, tuesday).stamps).toBe(4);
  });

  it("reward can only be redeemed once the goal is reached, then the card resets", () => {
    expect(redeem(b(7), 8, 1)).toEqual({ ok: false, reason: "incomplete" });
    const r = redeem(b(8), 8, 1);
    expect(r.ok && r.balance.stamps).toBe(0);
    expect(r.ok && r.balance.redeemed).toBe(1);
  });

  it("lowering the goal clamps balances to the new goal", () => {
    expect(clampToGoal(9, 5)).toBe(5);
  });

  it("generates and verifies HMAC-SHA256 TOTP codes with ±1 window tolerance", () => {
    const now = 1_750_000_000_000;
    const serial = "ST-COF-0017";
    const code = totpCode(serial, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(totpSecondsLeft(now)).toBeGreaterThan(0);
    expect(totpSecondsLeft(now)).toBeLessThanOrEqual(TOTP_WINDOW_S);

    // Válido en ventana actual y ±1 paso
    expect(verifyTotpCode(serial, code, now)).toBe(true);
    expect(verifyTotpCode(serial, code, now + TOTP_WINDOW_S * 1000)).toBe(true);
    // Expirado tras 2 ventanas o serial distinto
    expect(verifyTotpCode(serial, code, now + TOTP_WINDOW_S * 2 * 1000)).toBe(false);
    expect(verifyTotpCode("ST-VET-0017", code, now)).toBe(false);
    expect(verifyTotpCode(serial, "000000", now)).toBe(code === "000000");
  });
});
