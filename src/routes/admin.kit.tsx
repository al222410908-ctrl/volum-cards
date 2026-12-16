import { createFileRoute } from "@tanstack/react-router";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileDown,
  FileImage,
  ImageIcon,
  Info,
  Layers,
  Moon,
  Palette,
  Printer,
  QrCode,
  Sparkles,
  Store,
  Sun,
  Trash2,
  Type,
  Upload,
  Wifi,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useVolum } from "@/lib/store";

export const Route = createFileRoute("/admin/kit")({
  head: () => ({
    meta: [
      { title: "Kit de Mostrador Imprimible — Volum Stamply" },
      {
        name: "description",
        content: "Personaliza y descarga el código QR y el acrílico de mostrador para tu negocio.",
      },
    ],
  }),
  component: AdminKitPage,
});

type FormatSize = "acrylic" | "letter" | "sticker";
type KitTheme = "light" | "dark";
type PrintTarget = "full-kit" | "qr-only";

interface AccentColor {
  id: string;
  name: string;
  hex: string;
}

const ACCENT_COLORS: AccentColor[] = [
  { id: "amber", name: "Oro Ámbar", hex: "#F59E0B" },
  { id: "emerald", name: "Esmeralda", hex: "#10B981" },
  { id: "cobalt", name: "Cobalto", hex: "#3B82F6" },
  { id: "magenta", name: "Fucsia", hex: "#EC4899" },
  { id: "mono", name: "Monocromo", hex: "#71717A" },
];

function AdminKitPage() {
  const { rules, preset, user, bizId } = useVolum();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Storage key por negocio
  const bizKey = user?.bizId || bizId || "coffee";
  const storageLogoKey = `stamply_kit_logo_${bizKey}`;

  // Objetivo activo de vista y descarga
  const [printTarget, setPrintTarget] = useState<PrintTarget>("full-kit");

  // Formato y estilos
  const [format, setFormat] = useState<FormatSize>("acrylic");
  const [kitTheme, setKitTheme] = useState<KitTheme>("light");
  const [accent, setAccent] = useState<AccentColor>(ACCENT_COLORS[0]);

  // Logotipo personalizado
  const [customLogo, setCustomLogo] = useState<string | null>(null);
  const [embedInQR, setEmbedInQR] = useState(true);
  const [showLogoInHeader, setShowLogoInHeader] = useState(true);

  // Textos personalizables
  const [venueTitle, setVenueTitle] = useState(rules?.venue || preset?.venue || "Mi Negocio");
  const [categorySubtitle, setCategorySubtitle] = useState(preset?.category || "Comercio Local");
  const [customCTA, setCustomCTA] = useState("Acerca tu celular o escanea aquí");
  const [customSubCTA, setCustomSubCTA] = useState("Sin descargar apps • Directo en tu celular");
  const [rewardText, setRewardText] = useState(
    rules?.reward ? `¡Gana: ${rules.reward}!` : "¡Gana premios al completar consumos!",
  );

  // Toggles de elementos
  const [showNfcBadge, setShowNfcBadge] = useState(true);
  const [showRewardFooter, setShowRewardFooter] = useState(true);
  const [showBrandFooter, setShowBrandFooter] = useState(true);

  // Estado de descarga
  const [downloading, setDownloading] = useState(false);

  // Cargar logo guardado en localStorage al montar
  useEffect(() => {
    try {
      const savedLogo =
        localStorage.getItem(storageLogoKey) ??
        localStorage.getItem(`volumcards_kit_logo_${bizKey}`);
      if (savedLogo) {
        setCustomLogo(savedLogo);
      }
    } catch {
      // Ignorar modo privado
    }
  }, [storageLogoKey, bizKey]);

  // Sincronizar datos si el comercio cambia
  useEffect(() => {
    if (rules?.venue) setVenueTitle(rules.venue);
    if (preset?.category) setCategorySubtitle(preset.category);
    if (rules?.reward) setRewardText(`¡Gana: ${rules.reward}!`);
  }, [rules?.venue, rules?.reward, preset?.category]);

  const Icon = preset?.icon || Store;
  const cardUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/card?bizId=${encodeURIComponent(bizKey)}&src=qr`
      : `https://stamply.app/card?bizId=${encodeURIComponent(bizKey)}&src=qr`;

  // Manejar subida de archivo de logo
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Por favor selecciona un archivo de imagen (PNG, JPG, SVG o WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("La imagen no debe exceder 5 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setCustomLogo(result);
        try {
          localStorage.setItem(storageLogoKey, result);
        } catch {
          // Si quota excedida
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setCustomLogo(null);
    try {
      localStorage.removeItem(storageLogoKey);
    } catch {
      // Ignorar
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ==========================================
  // IMPRESIÓN INFALIBLE CON IFRAME AISLADO
  // ==========================================
  const triggerPrint = (target: PrintTarget) => {
    const elementId = target === "full-kit" ? "printable-counter-kit" : "printable-qr-only";
    const element = document.getElementById(elementId);
    if (!element) return;

    // Crear o reutilizar un iframe invisible aislado del layout
    let iframe = document.getElementById("stamply-print-iframe") as HTMLIFrameElement;
    if (iframe) {
      iframe.remove();
    }
    iframe = document.createElement("iframe");
    iframe.id = "stamply-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    // Copiar estilos del documento principal para preservar todas las clases de Tailwind y fuentes
    const styles = Array.from(document.querySelectorAll("style, link[rel='stylesheet']"))
      .map((el) => el.outerHTML)
      .join("\n");

    const printTitle =
      target === "full-kit" ? `${venueTitle} — Kit de Mostrador` : `${venueTitle} — Código QR`;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="utf-8" />
          <title>${printTitle}</title>
          ${styles}
          <style>
            @page {
              margin: 0;
              size: ${format === "acrylic" ? "100mm 150mm" : format === "letter" ? "A5" : "100mm 100mm"};
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              box-sizing: border-box;
            }
            html, body {
              margin: 0 !important;
              padding: 8mm !important;
              background: #ffffff !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              min-height: 100vh !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
            }
            .print-wrapper {
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              width: 100% !important;
              padding: 10px !important;
            }
            #${elementId} {
              box-shadow: none !important;
              margin: 0 auto !important;
              max-width: 100% !important;
            }
          </style>
        </head>
        <body>
          <div class="print-wrapper">
            ${element.outerHTML}
          </div>
        </body>
      </html>
    `);
    doc.close();

    // Esperar a que imágenes, fuentes y SVG se dibujen y disparar impresión nativa
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 400);
  };

  // ==========================================
  // DESCARGA DE SOLO QR EN PNG (1000x1000)
  // ==========================================
  const handleDownloadQROnly = async () => {
    setDownloading(true);
    try {
      const svg = document.getElementById("qr-svg-node");
      if (!svg) return;

      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const size = 1200;
      canvas.width = size;
      canvas.height = size;

      // Fondo blanco puro
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);

      // Dibujar SVG de QR
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => {
          ctx.drawImage(img, 100, 100, size - 200, size - 200);
          resolve();
        };
        img.onerror = reject;
        img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
      });

      // Dibujar logo excavado en centro si está activo
      if (customLogo && embedInQR) {
        const logoImg = new Image();
        await new Promise<void>((resolve) => {
          logoImg.onload = () => {
            const logoSize = size * 0.22;
            const logoX = (size - logoSize) / 2;
            const logoY = (size - logoSize) / 2;

            // Marco protector blanco
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.roundRect(logoX - 12, logoY - 12, logoSize + 24, logoSize + 24, 20);
            ctx.fill();

            ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
            resolve();
          };
          logoImg.onerror = () => resolve();
          logoImg.src = customLogo;
        });
      }

      // Nombre del negocio al pie del QR
      ctx.fillStyle = "#09090b";
      ctx.font = "bold 32px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(venueTitle, size / 2, size - 50);

      const pngFile = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `QR-${venueTitle.replace(/\s+/g, "-")}.png`;
      link.href = pngFile;
      link.click();
    } catch (err) {
      console.error("Error al descargar QR:", err);
    } finally {
      setDownloading(false);
    }
  };

  // ==========================================
  // DESCARGA DEL KIT COMPLETO EN PNG (1200x1800)
  // ==========================================
  const handleDownloadFullKit = async () => {
    setDownloading(true);
    try {
      const svg = document.getElementById("qr-svg-node");
      if (!svg) return;

      const svgData = new XMLSerializer().serializeToString(svg);

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const w = 1200;
      const h = format === "sticker" ? 1200 : format === "letter" ? 1700 : 1800;
      canvas.width = w;
      canvas.height = h;

      const isDark = kitTheme === "dark";

      // 1. Fondo de la tarjeta con esquinas redondeadas
      ctx.fillStyle = isDark ? "#09090b" : "#ffffff";
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, 60);
      ctx.fill();

      // Borde sutil
      ctx.strokeStyle = isDark ? "#27272a" : "#e4e4e7";
      ctx.lineWidth = 4;
      ctx.stroke();

      let currentY = 120;

      // 2. Cabecera: Logotipo o Icono
      if (showLogoInHeader && customLogo) {
        const logoImg = new Image();
        await new Promise<void>((resolve) => {
          logoImg.onload = () => {
            const logoBoxSize = 160;
            const logoBoxX = (w - logoBoxSize) / 2;
            const logoBoxY = currentY;

            // Tarjeta de fondo para logo
            ctx.fillStyle = isDark ? "#18181b" : "#f4f4f5";
            ctx.beginPath();
            ctx.roundRect(logoBoxX, logoBoxY, logoBoxSize, logoBoxSize, 36);
            ctx.fill();

            // Borde
            ctx.strokeStyle = isDark ? "#27272a" : "#e4e4e7";
            ctx.lineWidth = 2;
            ctx.stroke();

            // Dibujar imagen centrada
            ctx.drawImage(
              logoImg,
              logoBoxX + 16,
              logoBoxY + 16,
              logoBoxSize - 32,
              logoBoxSize - 32,
            );
            resolve();
          };
          logoImg.onerror = () => resolve();
          logoImg.src = customLogo;
        });
        currentY += 190;
      } else {
        // Icono circular
        const iconSize = 130;
        const iconX = (w - iconSize) / 2;
        ctx.fillStyle = isDark ? "#18181b" : "#0f172a";
        ctx.beginPath();
        ctx.roundRect(iconX, currentY, iconSize, iconSize, 32);
        ctx.fill();
        currentY += 160;
      }

      // 3. Nombre del negocio
      ctx.fillStyle = isDark ? "#ffffff" : "#09090b";
      ctx.font = "900 56px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(venueTitle.toUpperCase(), w / 2, currentY);
      currentY += 44;

      // Subtítulo de categoría
      ctx.fillStyle = isDark ? "#a1a1aa" : "#71717a";
      ctx.font = "bold 26px monospace";
      ctx.fillText(categorySubtitle.toUpperCase(), w / 2, currentY);
      currentY += 60;

      // 4. Caja del Código QR
      const qrBoxSize = format === "sticker" ? 520 : 580;
      const qrBoxX = (w - qrBoxSize) / 2;
      const qrBoxY = currentY;

      // Fondo del contenedor del QR
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 40);
      ctx.fill();
      ctx.strokeStyle = isDark ? "#3f3f46" : "#cbd5e1";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Dibujar QR SVG
      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => {
          ctx.drawImage(qrImg, qrBoxX + 40, qrBoxY + 40, qrBoxSize - 80, qrBoxSize - 80);
          resolve();
        };
        qrImg.onerror = reject;
        qrImg.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
      });

      // Dibujar logo excavado en centro del QR si aplica
      if (customLogo && embedInQR) {
        const logoImg = new Image();
        await new Promise<void>((resolve) => {
          logoImg.onload = () => {
            const innerSize = qrBoxSize * 0.24;
            const innerX = (w - innerSize) / 2;
            const innerY = qrBoxY + (qrBoxSize - innerSize) / 2;

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.roundRect(innerX - 10, innerY - 10, innerSize + 20, innerSize + 20, 16);
            ctx.fill();

            ctx.drawImage(logoImg, innerX, innerY, innerSize, innerSize);
            resolve();
          };
          logoImg.onerror = () => resolve();
          logoImg.src = customLogo;
        });
      }

      // Badge NFC & QR
      if (showNfcBadge) {
        const badgeW = 200;
        const badgeH = 50;
        const badgeX = (w - badgeW) / 2;
        const badgeY = qrBoxY + qrBoxSize - 25;

        ctx.fillStyle = "#09090b";
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 25);
        ctx.fill();
        ctx.strokeStyle = isDark ? "#3f3f46" : "#09090b";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 20px monospace";
        ctx.fillText("•))  NFC & QR", w / 2, badgeY + 32);
      }

      currentY += qrBoxSize + 70;

      // 5. Llamado a la Acción (CTA)
      ctx.fillStyle = isDark ? "#ffffff" : "#09090b";
      ctx.font = "900 40px -apple-system, sans-serif";
      ctx.fillText(customCTA, w / 2, currentY);
      currentY += 40;

      ctx.fillStyle = isDark ? "#a1a1aa" : "#64748b";
      ctx.font = "500 24px -apple-system, sans-serif";
      ctx.fillText(customSubCTA, w / 2, currentY);
      currentY += 50;

      // 6. Sección de Recompensa
      if (showRewardFooter && format !== "sticker") {
        // Línea divisora
        ctx.strokeStyle = isDark ? "#27272a" : "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(140, currentY);
        ctx.lineTo(w - 140, currentY);
        ctx.stroke();
        currentY += 45;

        // Píldora de consumos
        const pillW = 480;
        const pillH = 52;
        const pillX = (w - pillW) / 2;

        ctx.fillStyle = `${accent.hex}22`;
        ctx.beginPath();
        ctx.roundRect(pillX, currentY, pillW, pillH, 26);
        ctx.fill();

        ctx.fillStyle = accent.hex;
        ctx.font = "bold 24px -apple-system, sans-serif";
        ctx.fillText(
          `✨ Acumula ${rules?.goal || 8} ${rules?.unitPlural || "Consumos"}`,
          w / 2,
          currentY + 35,
        );
        currentY += 85;

        // Texto del premio
        ctx.fillStyle = isDark ? "#f4f4f5" : "#09090b";
        ctx.font = "900 34px -apple-system, sans-serif";
        ctx.fillText(rewardText, w / 2, currentY);
        currentY += 45;

        if (showBrandFooter) {
          ctx.fillStyle = isDark ? "#52525b" : "#94a3b8";
          ctx.font = "18px monospace";
          ctx.fillText("Potenciado por Volum Stamply • Lealtad Digital", w / 2, currentY);
        }
      }

      // Descargar archivo PNG
      const pngFile = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = `Kit-Mostrador-${venueTitle.replace(/\s+/g, "-")}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    } catch (err) {
      console.error("Error al descargar Kit Completo:", err);
    } finally {
      setDownloading(false);
    }
  };

  // Dimensiones del QR en pantalla
  const qrScreenSize = format === "letter" ? 180 : format === "sticker" ? 150 : 144;
  const qrLogoScreenSize = Math.round(qrScreenSize * 0.24);

  return (
    <div className="p-4 md:p-8 space-y-6">
      {/* Input de archivo invisible para subir logo */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleLogoUpload}
        className="hidden"
      />

      {/* Encabezado Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
              Kit de Mostrador Imprimible
            </h1>
            <span className="label-mono px-2 py-0.5 rounded-full bg-brand/10 text-brand border border-brand/20">
              Impresión y Descarga
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Imprime o descarga el cartel completo de acrílico tal como se ve o únicamente el código
            QR.
          </p>
        </div>

        {/* Botones de acción principales */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={printTarget === "full-kit" ? handleDownloadFullKit : handleDownloadQROnly}
            disabled={downloading}
            className="flex items-center gap-2 text-xs"
          >
            <Download className="size-3.5 text-brand" />
            {downloading
              ? "Generando..."
              : printTarget === "full-kit"
                ? "Descargar Cartel Completo (PNG)"
                : "Descargar Solo QR (PNG)"}
          </Button>

          <Button
            type="button"
            onClick={() => triggerPrint(printTarget)}
            className="flex items-center gap-2 bg-brand text-brand-foreground hover:bg-brand/90 font-semibold text-xs shadow-md"
          >
            <Printer className="size-3.5" />
            {printTarget === "full-kit" ? "Imprimir Cartel Completo" : "Imprimir Solo Código QR"}
          </Button>
        </div>
      </div>

      {/* Selector de Objetivo (Cartel Completo vs Solo QR) */}
      <div className="rounded-xl border border-hairline bg-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-brand" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
            ¿Qué deseas imprimir o descargar?
          </span>
        </div>

        <div className="flex items-center gap-2 bg-graphite/40 p-1 rounded-lg border border-hairline">
          <button
            type="button"
            onClick={() => setPrintTarget("full-kit")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition-all ${
              printTarget === "full-kit"
                ? "bg-brand text-brand-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Store className="size-3.5" />
            <span>Kit Completo (Acrílico)</span>
          </button>

          <button
            type="button"
            onClick={() => setPrintTarget("qr-only")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition-all ${
              printTarget === "qr-only"
                ? "bg-brand text-brand-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <QrCode className="size-3.5" />
            <span>Solo Código QR</span>
          </button>
        </div>
      </div>

      {/* Editor & Vista Previa */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:hidden">
        {/* COLUMNA DE CONTROLES (5 columnas) */}
        <div className="lg:col-span-5 space-y-5">
          {/* 1. Logotipo del Comercio */}
          <div className="rounded-xl border border-hairline bg-card p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileImage className="size-4 text-brand" />
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                  1. Logotipo de tu Negocio
                </h3>
              </div>
              {customLogo && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                  <CheckCircle2 className="size-3" />
                  Logo activo
                </span>
              )}
            </div>

            {customLogo ? (
              <div className="flex items-center gap-3 p-3 rounded-lg border border-hairline bg-graphite/40">
                <div className="size-14 rounded-lg border border-hairline bg-white p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                  <img
                    src={customLogo}
                    alt="Logo del negocio"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground truncate">Logotipo cargado</p>
                  <p className="text-[11px] text-muted-foreground">
                    Se incluirá en el cartel y en el centro del QR
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[11px] font-semibold text-brand hover:underline"
                    >
                      Cambiar imagen
                    </button>
                    <span className="text-muted-foreground">•</span>
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="text-[11px] font-semibold text-rose-400 hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="size-3" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-hairline hover:border-brand/60 rounded-xl p-5 text-center transition-colors bg-graphite/20 hover:bg-brand/5 group"
              >
                <div className="size-10 rounded-full bg-brand/10 text-brand mx-auto flex items-center justify-center group-hover:scale-105 transition-transform mb-2">
                  <Upload className="size-5" />
                </div>
                <p className="text-xs font-semibold text-foreground">
                  Sube el logo de tu negocio aquí
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  PNG, JPG, SVG o WebP (hasta 5 MB)
                </p>
              </div>
            )}

            {/* Opciones del logo */}
            {customLogo && (
              <div className="pt-2 space-y-2 border-t border-hairline">
                <label className="flex items-center justify-between text-xs cursor-pointer select-none">
                  <span className="text-muted-foreground">
                    Incrustar logo en el centro del código QR
                  </span>
                  <input
                    type="checkbox"
                    checked={embedInQR}
                    onChange={(e) => setEmbedInQR(e.target.checked)}
                    className="accent-brand rounded size-4"
                  />
                </label>
                <label className="flex items-center justify-between text-xs cursor-pointer select-none">
                  <span className="text-muted-foreground">Mostrar logo en cabecera del cartel</span>
                  <input
                    type="checkbox"
                    checked={showLogoInHeader}
                    onChange={(e) => setShowLogoInHeader(e.target.checked)}
                    className="accent-brand rounded size-4"
                  />
                </label>
              </div>
            )}
          </div>

          {/* 2. Tema del Cartel: Oscuro vs Claro */}
          <div className="rounded-xl border border-hairline bg-card p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Palette className="size-4 text-brand" />
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                2. Tema del Cartel
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setKitTheme("light")}
                className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all ${
                  kitTheme === "light"
                    ? "border-brand bg-brand/10 text-foreground ring-1 ring-brand"
                    : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
                }`}
              >
                <div className="size-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-amber-600 shrink-0 shadow-sm">
                  <Sun className="size-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Tema Claro</div>
                  <div className="text-[10px] text-muted-foreground">Blanco editorial limpio</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setKitTheme("dark")}
                className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all ${
                  kitTheme === "dark"
                    ? "border-brand bg-brand/10 text-foreground ring-1 ring-brand"
                    : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
                }`}
              >
                <div className="size-8 rounded-lg bg-neutral-950 border border-neutral-700 flex items-center justify-center text-amber-400 shrink-0">
                  <Moon className="size-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Tema Oscuro</div>
                  <div className="text-[10px] text-muted-foreground">Obsidiana de lujo</div>
                </div>
              </button>
            </div>

            {/* Selector de color de acento */}
            <div className="pt-2 border-t border-hairline space-y-2">
              <label className="text-[11px] font-mono text-muted-foreground block">
                Color de Acento en el Cartel:
              </label>
              <div className="flex items-center gap-2">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    title={c.name}
                    onClick={() => setAccent(c)}
                    className={`size-7 rounded-full border-2 transition-transform flex items-center justify-center ${
                      accent.id === c.id
                        ? "scale-110 border-white shadow-md"
                        : "border-transparent opacity-80 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {accent.id === c.id && <Check className="size-3 text-white" />}
                  </button>
                ))}
                <span className="text-xs text-muted-foreground font-mono ml-1">{accent.name}</span>
              </div>
            </div>
          </div>

          {/* 3. Formato y Tamaño de Impresión */}
          <div className="rounded-xl border border-hairline bg-card p-5 space-y-3.5">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
              3. Formato Físico
            </h3>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFormat("acrylic")}
                className={`p-3 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                  format === "acrylic"
                    ? "border-brand bg-brand/10 text-foreground font-semibold"
                    : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="text-xs font-bold block">Acrílico</span>
                <span className="text-[10px] text-muted-foreground">10 x 15 cm</span>
              </button>

              <button
                type="button"
                onClick={() => setFormat("letter")}
                className={`p-3 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                  format === "letter"
                    ? "border-brand bg-brand/10 text-foreground font-semibold"
                    : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="text-xs font-bold block">Cartel A5</span>
                <span className="text-[10px] text-muted-foreground">Media Carta</span>
              </button>

              <button
                type="button"
                onClick={() => setFormat("sticker")}
                className={`p-3 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                  format === "sticker"
                    ? "border-brand bg-brand/10 text-foreground font-semibold"
                    : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="text-xs font-bold block">Sticker</span>
                <span className="text-[10px] text-muted-foreground">8 x 8 cm</span>
              </button>
            </div>
          </div>

          {/* 4. Textos y Personalización */}
          <div className="rounded-xl border border-hairline bg-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Type className="size-4 text-brand" />
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                4. Textos del Cartel
              </h3>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                  Nombre del Comercio
                </label>
                <input
                  type="text"
                  value={venueTitle}
                  onChange={(e) => setVenueTitle(e.target.value)}
                  className="w-full bg-background border border-hairline rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                  Llamado a la Acción (CTA)
                </label>
                <input
                  type="text"
                  value={customCTA}
                  onChange={(e) => setCustomCTA(e.target.value)}
                  className="w-full bg-background border border-hairline rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                  Texto de Recompensa
                </label>
                <input
                  type="text"
                  value={rewardText}
                  onChange={(e) => setRewardText(e.target.value)}
                  className="w-full bg-background border border-hairline rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {/* Toggles de elementos */}
            <div className="pt-2 border-t border-hairline space-y-2">
              <label className="flex items-center justify-between text-xs cursor-pointer select-none">
                <span className="text-muted-foreground">Mostrar badge de Contactless / NFC</span>
                <input
                  type="checkbox"
                  checked={showNfcBadge}
                  onChange={(e) => setShowNfcBadge(e.target.checked)}
                  className="accent-brand rounded size-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs cursor-pointer select-none">
                <span className="text-muted-foreground">
                  Mostrar pie de recompensa ({rules?.goal || 8} consumos)
                </span>
                <input
                  type="checkbox"
                  checked={showRewardFooter}
                  onChange={(e) => setShowRewardFooter(e.target.checked)}
                  className="accent-brand rounded size-4"
                />
              </label>
            </div>
          </div>
        </div>

        {/* COLUMNA DE VISTA PREVIA (7 columnas) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center p-6 md:p-10 rounded-2xl border border-hairline bg-neutral-950/40 relative">
          <div className="w-full flex items-center justify-between mb-4">
            <span className="text-[11px] font-mono text-muted-foreground uppercase tracking-widest">
              Vista Previa •{" "}
              {printTarget === "full-kit"
                ? `Cartel Completo (${format === "acrylic" ? "10 x 15 cm" : format === "letter" ? "A5" : "Sticker 8 x 8 cm"})`
                : "Solo Código QR"}
            </span>
            <span className="text-[11px] font-mono text-muted-foreground uppercase tracking-widest">
              Tema: {kitTheme === "dark" ? "Oscuro" : "Claro"}
            </span>
          </div>

          {/* ======================================================== */}
          {/* OPCIÓN 1: EL FLYER FÍSICO IMPRIMIBLE COMPLETO */}
          {/* ======================================================== */}
          <div
            id="printable-counter-kit"
            className={`${printTarget === "full-kit" ? "flex" : "hidden"} w-full transition-all duration-200 rounded-3xl p-8 flex-col items-center justify-between text-center relative border shadow-2xl ${
              kitTheme === "dark"
                ? "bg-neutral-950 text-white border-neutral-800"
                : "bg-white text-slate-950 border-slate-200"
            } ${
              format === "acrylic"
                ? "max-w-[340px] aspect-[10/15]"
                : format === "letter"
                  ? "max-w-[440px] aspect-[148/210]"
                  : "max-w-[320px] aspect-square"
            }`}
          >
            {/* Cabecera del Comercio */}
            <div className="space-y-1.5 w-full flex flex-col items-center">
              {showLogoInHeader && customLogo ? (
                <div
                  className={`size-16 rounded-2xl p-2 flex items-center justify-center shadow-md mb-1 border ${
                    kitTheme === "dark"
                      ? "bg-neutral-900 border-neutral-700"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <img
                    src={customLogo}
                    alt={venueTitle}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                <div
                  className={`size-12 rounded-2xl flex items-center justify-center shadow-md mb-1 border ${
                    kitTheme === "dark"
                      ? "bg-neutral-900 border-neutral-800"
                      : "bg-slate-900 border-slate-950 text-white"
                  }`}
                >
                  <Icon className="size-6" style={{ color: accent.hex }} />
                </div>
              )}

              <h2
                className={`text-xl md:text-2xl font-black tracking-tight leading-tight uppercase font-sans ${
                  kitTheme === "dark" ? "text-white" : "text-slate-950"
                }`}
              >
                {venueTitle}
              </h2>

              <span
                className={`text-[10px] md:text-[11px] font-mono tracking-widest uppercase font-semibold block ${
                  kitTheme === "dark" ? "text-neutral-400" : "text-slate-500"
                }`}
              >
                {categorySubtitle}
              </span>
            </div>

            {/* Código QR Central con Badge NFC */}
            <div className="my-auto py-2 flex flex-col items-center">
              <div
                className={`p-3.5 rounded-2xl shadow-xl relative border ${
                  kitTheme === "dark" ? "bg-white border-neutral-700" : "bg-white border-slate-300"
                }`}
              >
                <QRCodeSVG
                  id="qr-svg-node"
                  value={cardUrl}
                  size={qrScreenSize}
                  level="H"
                  includeMargin={false}
                  className="rounded-lg"
                  imageSettings={
                    customLogo && embedInQR
                      ? {
                          src: customLogo,
                          height: qrLogoScreenSize,
                          width: qrLogoScreenSize,
                          excavate: true,
                        }
                      : undefined
                  }
                />

                {/* Badge Contactless / NFC Central */}
                {showNfcBadge && (
                  <div
                    className={`absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 shadow-lg whitespace-nowrap border ${
                      kitTheme === "dark"
                        ? "bg-neutral-900 border-neutral-700 text-white"
                        : "bg-slate-900 border-slate-950 text-white"
                    }`}
                  >
                    <Wifi className="size-3 rotate-90" style={{ color: accent.hex }} />
                    <span className="font-mono tracking-wider">NFC & QR</span>
                  </div>
                )}
              </div>

              <p
                className={`font-black text-sm md:text-base mt-5 font-sans tracking-tight ${
                  kitTheme === "dark" ? "text-white" : "text-slate-950"
                }`}
              >
                {customCTA}
              </p>
              <p
                className={`text-[11px] font-medium mt-0.5 ${
                  kitTheme === "dark" ? "text-neutral-400" : "text-slate-500"
                }`}
              >
                {customSubCTA}
              </p>
            </div>

            {/* Recompensa Destacada en la Base */}
            {showRewardFooter && (
              <div
                className={`w-full pt-3 border-t space-y-1 ${
                  kitTheme === "dark" ? "border-neutral-800" : "border-slate-200"
                }`}
              >
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: `${accent.hex}22`,
                    color: accent.hex,
                  }}
                >
                  <Sparkles className="size-3.5" />
                  <span>
                    Acumula {rules?.goal || 8} {rules?.unitPlural || "Consumos"}
                  </span>
                </div>

                <p
                  className={`text-xs font-black font-sans ${
                    kitTheme === "dark" ? "text-neutral-200" : "text-slate-900"
                  }`}
                >
                  {rewardText}
                </p>

                {showBrandFooter && (
                  <span
                    className={`text-[9px] font-mono block pt-1 ${
                      kitTheme === "dark" ? "text-neutral-500" : "text-slate-400"
                    }`}
                  >
                    Potenciado por Volum Stamply • Lealtad Digital
                  </span>
                )}
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* OPCIÓN 2: SOLO CÓDIGO QR LIMPIO (Para stickers o mesas) */}
          {/* ======================================================== */}
          <div
            id="printable-qr-only"
            className={`${printTarget === "qr-only" ? "flex" : "hidden"} w-full max-w-[340px] aspect-square rounded-3xl p-8 flex-col items-center justify-between text-center relative border shadow-2xl ${
              kitTheme === "dark"
                ? "bg-neutral-950 text-white border-neutral-800"
                : "bg-white text-slate-950 border-slate-200"
            }`}
          >
            <div className="space-y-1 w-full">
              <h2
                className={`text-lg font-black tracking-tight uppercase font-sans ${
                  kitTheme === "dark" ? "text-white" : "text-slate-950"
                }`}
              >
                {venueTitle}
              </h2>
              <span
                className={`text-[10px] font-mono tracking-widest uppercase block ${
                  kitTheme === "dark" ? "text-neutral-400" : "text-slate-500"
                }`}
              >
                Tarjeta Digital de Lealtad
              </span>
            </div>

            <div className="my-auto py-2 flex flex-col items-center">
              <div
                className={`p-4 rounded-2xl shadow-xl relative border ${
                  kitTheme === "dark" ? "bg-white border-neutral-700" : "bg-white border-slate-300"
                }`}
              >
                <QRCodeSVG
                  value={cardUrl}
                  size={170}
                  level="H"
                  includeMargin={false}
                  className="rounded-lg"
                  imageSettings={
                    customLogo && embedInQR
                      ? {
                          src: customLogo,
                          height: 42,
                          width: 42,
                          excavate: true,
                        }
                      : undefined
                  }
                />

                {showNfcBadge && (
                  <div
                    className={`absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 shadow-lg whitespace-nowrap border ${
                      kitTheme === "dark"
                        ? "bg-neutral-900 border-neutral-700 text-white"
                        : "bg-slate-900 border-slate-950 text-white"
                    }`}
                  >
                    <Wifi className="size-3 rotate-90" style={{ color: accent.hex }} />
                    <span className="font-mono tracking-wider">NFC & QR</span>
                  </div>
                )}
              </div>
            </div>

            <p
              className={`text-xs font-semibold ${
                kitTheme === "dark" ? "text-neutral-300" : "text-slate-700"
              }`}
            >
              Escanea para abrir tu tarjeta y sellos
            </p>
          </div>

          {/* Accesos rápidos debajo de la vista previa */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => triggerPrint("full-kit")}
              className="px-3 py-1.5 rounded-lg border border-hairline bg-card hover:bg-accent text-xs font-medium text-foreground flex items-center gap-1.5 transition-colors"
            >
              <Printer className="size-3.5 text-brand" />
              <span>Imprimir Cartel Completo</span>
            </button>

            <button
              type="button"
              onClick={() => triggerPrint("qr-only")}
              className="px-3 py-1.5 rounded-lg border border-hairline bg-card hover:bg-accent text-xs font-medium text-foreground flex items-center gap-1.5 transition-colors"
            >
              <QrCode className="size-3.5 text-brand" />
              <span>Imprimir Solo QR</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFullKit}
              disabled={downloading}
              className="px-3 py-1.5 rounded-lg border border-hairline bg-card hover:bg-accent text-xs font-medium text-foreground flex items-center gap-1.5 transition-colors"
            >
              <FileDown className="size-3.5 text-brand" />
              <span>Descargar Cartel PNG</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadQROnly}
              disabled={downloading}
              className="px-3 py-1.5 rounded-lg border border-hairline bg-card hover:bg-accent text-xs font-medium text-foreground flex items-center gap-1.5 transition-colors"
            >
              <Download className="size-3.5 text-brand" />
              <span>Descargar QR PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
