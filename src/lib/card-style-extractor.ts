/**
 * Smart client-side visual analyzer for physical loyalty cards, menus, or flyers.
 * Extracts dominant brand color, secondary accent, luminance tone, and visual style
 * without external API costs or latency.
 */

export interface ExtractedCardStyle {
  primaryHex: string;
  accentHex: string;
  tone: "light" | "dark";
  styleLabel: string;
  bgDataUrl: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagen inválido."));
      img.onload = () => resolve(img);
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(file: File, maxDim = 256, quality = 0.85): Promise<string> {
  const img = await loadImageFromFile(file);
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas no disponible.");
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/webp", quality);
}

export async function extractCardStyleFromImage(file: File): Promise<ExtractedCardStyle> {
  const img = await loadImageFromFile(file);

  // 1. Sample on a 96x96 canvas for fast palette extraction
  const sampleSize = 96;
  const canvas = document.createElement("canvas");
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas no disponible.");
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);

  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);
  const bins = new Map<string, { r: number; g: number; b: number; count: number; sat: number }>();

  let lumSum = 0;
  let pixelCount = 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] ?? 255;
    if (a < 128) continue;
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    lumSum += lum;
    pixelCount++;

    // Skip near-white / near-black neutrals for brand accent extraction
    if (max < 25 || min > 235) continue;

    const sat = max === 0 ? 0 : (max - min) / max;
    // Quantize to 24-unit buckets
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;

    const prev = bins.get(key);
    if (prev) {
      prev.r += r;
      prev.g += g;
      prev.b += b;
      prev.count++;
    } else {
      bins.set(key, { r, g, b, count: 1, sat });
    }
  }

  const avgLum = pixelCount > 0 ? lumSum / pixelCount : 0.7;
  const tone: "light" | "dark" = avgLum < 0.44 ? "dark" : "light";

  // Score buckets by frequency * (0.4 + saturation) so vibrant brand colors win over gray paper
  const ranked = Array.from(bins.values()).sort(
    (a, b) => b.count * (0.35 + b.sat * 1.8) - a.count * (0.35 + a.sat * 1.8),
  );

  const top = ranked[0];
  const second = ranked.find(
    (c) =>
      top &&
      Math.abs(c.r / c.count - top.r / top.count) +
        Math.abs(c.g / c.count - top.g / top.count) +
        Math.abs(c.b / c.count - top.b / top.count) >
        90,
  );

  const primaryHex = top
    ? rgbToHex(top.r / top.count, top.g / top.count, top.b / top.count)
    : "#D97706";
  const accentHex = second
    ? rgbToHex(second.r / second.count, second.g / second.count, second.b / second.count)
    : primaryHex;

  const avgSat = top ? top.sat : 0.4;
  let styleLabel = "Editorial Minimalista";
  if (tone === "dark" && avgSat < 0.45) styleLabel = "Boutique Oscuro";
  else if (avgSat >= 0.55) styleLabel = "Vibrante Moderno";
  else if (tone === "light" && avgSat >= 0.25) styleLabel = "Craft & Cálido";

  // 2. Create compressed background texture for virtual card replication
  const bgScale = Math.min(1, 720 / Math.max(img.width, img.height));
  const bgW = Math.max(1, Math.round(img.width * bgScale));
  const bgH = Math.max(1, Math.round(img.height * bgScale));
  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = bgW;
  bgCanvas.height = bgH;
  const bgCtx = bgCanvas.getContext("2d");
  if (bgCtx) bgCtx.drawImage(img, 0, 0, bgW, bgH);
  const bgDataUrl = bgCanvas.toDataURL("image/webp", 0.78);

  return {
    primaryHex,
    accentHex,
    tone,
    styleLabel,
    bgDataUrl,
  };
}
