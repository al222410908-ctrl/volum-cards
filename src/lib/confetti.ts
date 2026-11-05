import confetti from "canvas-confetti";

/** Resolve a CSS custom property (oklch) into a hex string canvas-confetti understands. */
function cssVarToHex(name: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d");
  if (!g) return undefined;
  g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  g.fillRect(0, 0, 1, 1);
  const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
  return `#${[r, gg, b].map((v) => (v ?? 0).toString(16).padStart(2, "0")).join("")}`;
}

export function fireRewardConfetti() {
  if (typeof window === "undefined") return;
  const colors = ["--brand", "--gold", "--stamp", "--foreground"]
    .map(cssVarToHex)
    .filter((c): c is string => Boolean(c));
  const base = { colors, ticks: 220, gravity: 1.05, scalar: 0.9, disableForReducedMotion: true };
  void confetti({ ...base, particleCount: 90, spread: 70, origin: { x: 0.5, y: 0.65 } });
  setTimeout(() => {
    void confetti({ ...base, particleCount: 50, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
    void confetti({ ...base, particleCount: 50, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
  }, 180);
}
