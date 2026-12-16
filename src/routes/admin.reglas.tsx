import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Gift,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageCircle,
  Palette,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wand2,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/volum/admin-bits";
import { WalletPass } from "@/components/volum/WalletPass";
import { STAMP_GOAL_OPTIONS, STAMP_ICON_OPTIONS } from "@/lib/businesses";
import { compressImageFile, extractCardStyleFromImage } from "@/lib/card-style-extractor";
import {
  HERO_CUSTOMER_ID,
  customerById,
  passSerial,
  type StaffMember,
  useVolum,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/reglas")({
  validateSearch: (search: Record<string, unknown>) => ({
    tab: search.tab === "config" ? ("config" as const) : ("reglas" as const),
  }),
  head: () => ({
    meta: [
      { title: "Reglas de lealtad — Panel Volum Stamply" },
      {
        name: "description",
        content: "Define nombre del negocio, meta de sellos, unidad, cajeros con PIN y premio.",
      },
      { property: "og:title", content: "Reglas de lealtad — Panel Volum Stamply" },
      {
        property: "og:description",
        content: "Diseña tu programa de sellos y administra tus cajeros.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RulesPage,
});

const inputCls =
  "h-11 w-full rounded-lg border border-hairline bg-obsidian px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="grid gap-2">
      <span className="label-mono">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

function RulesPage() {
  const { tab: searchTab } = Route.useSearch();
  const { rules, updateRules, preset, balanceOf, bizId, ensurePosPairingCode } = useVolum();
  const hero = customerById(HERO_CUSTOMER_ID)!;

  // Estado de pestañas: Reglas vs Configuración del Negocio
  const [activeTab, setActiveTab] = useState<"reglas" | "config">(searchTab);

  useEffect(() => {
    setActiveTab(searchTab);
  }, [searchTab]);

  // Estado de análisis IA de identidad visual
  const [analyzingStyle, setAnalyzingStyle] = useState(false);

  const handleAnalyzeCardImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzingStyle(true);
    try {
      const style = await extractCardStyleFromImage(file);
      updateRules({
        customColor: style.primaryHex,
        customAccentColor: style.accentHex,
        customCardBgUrl: style.bgDataUrl,
        customCardTone: style.tone,
        customStyleLabel: style.styleLabel,
      });
      toast.success(`Estilo "${style.styleLabel}" replicado en tu tarjeta`, {
        description: `Color detectado: ${style.primaryHex}`,
      });
    } catch {
      toast.error("No se pudo analizar la imagen. Prueba con PNG o JPG.");
    } finally {
      setAnalyzingStyle(false);
      e.target.value = "";
    }
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 256, 0.85);
      updateRules({ customLogoUrl: dataUrl });
      toast.success("Logo aplicado a tu tarjeta 3D");
    } catch {
      toast.error("No se pudo cargar el logo.");
    } finally {
      e.target.value = "";
    }
  };

  // Estado para nuevo cajero
  const [newCashierName, setNewCashierName] = useState("");
  const [newCashierPin, setNewCashierPin] = useState("");
  const [showAddCashier, setShowAddCashier] = useState(false);

  const staffList: StaffMember[] = rules?.staff || [
    {
      id: "staff-01",
      name: "Caja Principal",
      pin: "1234",
      role: "cashier",
      active: true,
      createdAt: Date.now(),
    },
  ];

  const handleAddCashier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCashierName.trim() || newCashierPin.length !== 4) {
      toast.error("Ingresa el nombre y un PIN de 4 dígitos");
      return;
    }

    const newStaff: StaffMember = {
      id: `staff-${Date.now()}`,
      name: newCashierName.trim(),
      pin: newCashierPin.trim(),
      role: "cashier",
      active: true,
      createdAt: Date.now(),
    };

    const updated = [...staffList, newStaff];
    updateRules({ staff: updated });
    setNewCashierName("");
    setNewCashierPin("");
    setShowAddCashier(false);
    toast.success(`Cajero ${newStaff.name} agregado`);
  };

  const handleRemoveCashier = (id: string) => {
    if (staffList.length <= 1) {
      toast.error("Debe existir al menos un cajero registrado");
      return;
    }
    const updated = staffList.filter((s) => s.id !== id);
    updateRules({ staff: updated });
    toast.info("Cajero eliminado");
  };

  const WEEKDAYS = [
    { day: 1, label: "Lun" },
    { day: 2, label: "Mar" },
    { day: 3, label: "Mié" },
    { day: 4, label: "Jue" },
    { day: 5, label: "Vie" },
    { day: 6, label: "Sáb" },
    { day: 0, label: "Dom" },
  ];

  const doubleDays = rules?.doubleStampDays ?? [];
  const toggleDoubleDay = (day: number) => {
    const next = doubleDays.includes(day)
      ? doubleDays.filter((d) => d !== day)
      : [...doubleDays, day];
    updateRules({ doubleStampDays: next });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <PageHead
        kicker={preset?.category || "Comercio Local"}
        title="Reglas & Configuración del Negocio"
        aside={
          <div className="flex items-center gap-2">
            <Link to="/admin/kit" asChild>
              <Button variant="brand" size="sm" className="flex items-center gap-1.5">
                <Printer className="size-3.5" /> Kit Mostrador
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          {/* Selector de Pestañas Estructuradas */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-hairline bg-graphite p-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("reglas")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-all",
                activeTab === "reglas"
                  ? "bg-card text-foreground shadow-sm border border-hairline"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Sparkles className="size-3.5 text-brand" />
              <span>1. Reglas de Lealtad</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("config")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-all",
                activeTab === "config"
                  ? "bg-card text-foreground shadow-sm border border-hairline"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Users className="size-3.5 text-brand" />
              <span>2. Configuración del Negocio</span>
            </button>
          </div>

          {activeTab === "reglas" && (
            <>
              {/* Formulario Principal de Reglas */}
              <form
                className="surface grid gap-6 rounded-2xl p-6"
                onSubmit={(e) => e.preventDefault()}
              >
                <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-brand">
                    1. Reglas del Programa de Fidelidad
                  </span>
                </div>

                <Field label="Nombre del negocio">
                  <input
                    className={inputCls}
                    value={rules?.venue || ""}
                    onChange={(e) => updateRules({ venue: e.target.value })}
                  />
                </Field>

                <div className="grid gap-2">
                  <span className="label-mono">Meta de sellos</span>
                  <div
                    className="grid grid-cols-4 gap-2"
                    role="radiogroup"
                    aria-label="Meta de sellos"
                  >
                    {STAMP_GOAL_OPTIONS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        role="radio"
                        aria-checked={(rules?.goal || 8) === g}
                        onClick={() => updateRules({ goal: g })}
                        className={cn(
                          "press flex h-11 items-center justify-center rounded-lg border border-hairline text-sm font-semibold transition-colors",
                          (rules?.goal || 8) === g
                            ? "border-brand bg-brand text-brand-foreground"
                            : "bg-graphite text-muted-foreground hover:bg-graphite-2 hover:text-foreground",
                        )}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Al reducir la meta, los clientes con más sellos se ajustan automáticamente.
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Unidad (singular)" hint="Taza, corte, sesión, consumo">
                    <input
                      className={inputCls}
                      value={rules?.unit || ""}
                      onChange={(e) => updateRules({ unit: e.target.value })}
                    />
                  </Field>
                  <Field label="Unidad (plural)" hint="Tazas, cortes, sesiones, consumos">
                    <input
                      className={inputCls}
                      value={rules?.unitPlural || ""}
                      onChange={(e) => updateRules({ unitPlural: e.target.value })}
                    />
                  </Field>
                </div>

                <Field label="Premio" hint="Lo que el cliente gana al completar la meta de sellos.">
                  <input
                    className={inputCls}
                    value={rules?.reward || ""}
                    onChange={(e) => updateRules({ reward: e.target.value })}
                  />
                </Field>

                <Field
                  label="Google Place ID"
                  hint="Identificador de tu negocio en Google Maps para canalizar reseñas al canjear."
                >
                  <input
                    className={inputCls}
                    value={rules?.placeId || ""}
                    onChange={(e) => updateRules({ placeId: e.target.value })}
                  />
                </Field>
              </form>

              {/* MECÁNICAS DE RETENCIÓN (BIENVENIDA, INTERMEDIO Y 2x) */}
              <div className="surface rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                  <Sparkles className="size-4 text-brand" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                    2. Mecánicas de Retención Inteligente
                  </span>
                </div>

                {/* Sello de bienvenida */}
                <div className="grid gap-2">
                  <span className="label-mono">Sellos de bienvenida al registrarse</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => updateRules({ welcomeStamps: count })}
                        className={cn(
                          "press flex h-10 items-center justify-center rounded-lg border border-hairline text-xs font-semibold transition-colors",
                          (rules?.welcomeStamps ?? 1) === count
                            ? "border-brand bg-brand text-brand-foreground"
                            : "bg-graphite text-muted-foreground hover:bg-graphite-2 hover:text-foreground",
                        )}
                      >
                        {count === 0
                          ? "Ninguno (0)"
                          : `+${count} ${count === 1 ? "sello" : "sellos"}`}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Regalar 1 sello al abrir la tarjeta aumenta drásticamente la probabilidad de
                    segunda visita.
                  </span>
                </div>

                {/* Premio intermedio */}
                <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
                  <Field label="Premio intermedio en">
                    <select
                      className={inputCls}
                      value={rules?.milestoneAt ?? 0}
                      onChange={(e) => updateRules({ milestoneAt: Number(e.target.value) })}
                    >
                      <option value={0}>Desactivado</option>
                      {Array.from(
                        { length: Math.max(0, (rules?.goal ?? 8) - 2) },
                        (_, idx) => idx + 2,
                      ).map((n) => (
                        <option key={n} value={n}>
                          Sello #{n}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    label="¿Qué gana a mitad de tarjeta?"
                    hint="Ej. Topping gratis, bebida chica o 15% desc."
                  >
                    <input
                      className={inputCls}
                      placeholder="Ej. Bebida chica o topping gratis"
                      value={rules?.milestoneReward ?? ""}
                      onChange={(e) => updateRules({ milestoneReward: e.target.value })}
                    />
                  </Field>
                </div>

                {/* Días de doble sello */}
                <div className="grid gap-2">
                  <div className="flex items-center gap-1.5">
                    <Zap className="size-3.5 text-amber-400" />
                    <span className="label-mono">Días de Doble Sello (2x) para días flojos</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAYS.map((w) => {
                      const active = doubleDays.includes(w.day);
                      return (
                        <button
                          key={w.day}
                          type="button"
                          onClick={() => toggleDoubleDay(w.day)}
                          className={cn(
                            "press h-10 rounded-lg border text-xs font-semibold transition-colors",
                            active
                              ? "border-amber-400 bg-amber-500/20 text-amber-300"
                              : "border-hairline bg-graphite text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {w.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "config" && (
            <>
              {/* PERSONALIZACIÓN VISUAL & REVERSO 3D (MINI-WEB) */}
              <div className="surface rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                  <Gift className="size-4 text-brand" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                    1. Identidad, Tarjeta 3D & Mini-Perfil
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nombre del negocio">
                    <input
                      className={inputCls}
                      value={rules?.venue || ""}
                      onChange={(e) => updateRules({ venue: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="Google Place ID"
                    hint="Para Google Maps y reseñas (gratis). Encuéntralo en Google Place ID Finder."
                  >
                    <input
                      className={inputCls}
                      value={rules?.placeId || ""}
                      onChange={(e) => updateRules({ placeId: e.target.value })}
                    />
                  </Field>
                </div>

                {/* RÉPLICA VISUAL CON IA DESDE TARJETA / CARTA EXISTENTE */}
                <div className="rounded-xl border border-brand/30 bg-brand/5 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <Wand2 className="size-4 text-brand" />
                        <span>Replicar diseño desde tu tarjeta o carta actual (IA)</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Sube una foto de tu tarjeta física, logo o menú; extraemos tus colores, tono
                        y textura para replicarlos en tu tarjeta 3D.
                      </p>
                    </div>
                    {rules?.customStyleLabel && (
                      <span className="shrink-0 rounded-full border border-brand/30 bg-card px-2 py-0.5 text-[10px] font-mono font-semibold text-brand">
                        {rules.customStyleLabel}
                      </span>
                    )}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-hairline bg-card px-3 py-2.5 text-xs font-semibold hover:border-brand/60 transition-colors">
                      <Upload className="size-3.5 text-brand" />
                      <span>
                        {analyzingStyle ? "Analizando diseño..." : "Subir tarjeta / carta (IA)"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAnalyzeCardImage}
                        disabled={analyzingStyle}
                        className="hidden"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-hairline bg-card px-3 py-2.5 text-xs font-semibold hover:border-brand/60 transition-colors">
                      <ImageIcon className="size-3.5 text-brand" />
                      <span>
                        {rules?.customLogoUrl ? "Cambiar logo propio" : "Subir logo propio"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadLogo}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-hairline/60">
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Palette className="size-3.5 text-brand" />
                      <span>Color de marca:</span>
                      <input
                        type="color"
                        value={rules?.customColor || "#D97706"}
                        onChange={(e) => updateRules({ customColor: e.target.value })}
                        className="h-7 w-10 cursor-pointer rounded border border-hairline bg-transparent p-0.5"
                      />
                      {rules?.customColor && (
                        <span className="font-mono text-[10px] text-foreground">
                          {rules.customColor}
                        </span>
                      )}
                    </label>

                    {(rules?.customColor || rules?.customLogoUrl || rules?.customCardBgUrl) && (
                      <button
                        type="button"
                        onClick={() =>
                          updateRules({
                            customColor: undefined,
                            customAccentColor: undefined,
                            customLogoUrl: undefined,
                            customCardBgUrl: undefined,
                            customStyleLabel: undefined,
                          })
                        }
                        className="text-[11px] font-mono text-muted-foreground hover:text-destructive underline"
                      >
                        Restaurar estilo base
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-2">
                  <span className="label-mono">Ícono de los sellos</span>
                  <div className="grid grid-cols-5 gap-2">
                    {STAMP_ICON_OPTIONS.map((opt) => {
                      const OptIcon = opt.icon;
                      const active = (rules?.stampIconKey ?? "auto") === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => updateRules({ stampIconKey: opt.key })}
                          className={cn(
                            "press flex flex-col items-center justify-center gap-1 rounded-lg border py-2 text-[10px] font-medium transition-colors",
                            active
                              ? "border-brand bg-brand/15 text-brand"
                              : "border-hairline bg-graphite text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <OptIcon className="size-4" />
                          <span className="truncate max-w-full px-1">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Field
                  label="Acerca del negocio (Reverso 3D)"
                  hint="Breve descripción de tu PyME que aparece al girar la tarjeta."
                >
                  <textarea
                    rows={2}
                    className="w-full rounded-lg border border-hairline bg-obsidian px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30"
                    placeholder="Ej. Café de especialidad tostado en lotes pequeños con panadería artesanal."
                    value={rules?.about ?? ""}
                    onChange={(e) => updateRules({ about: e.target.value })}
                  />
                </Field>

                <Field
                  label="Promo del día (Reverso 3D)"
                  hint="Se muestra al girar la tarjeta para ver información del local."
                >
                  <input
                    className={inputCls}
                    placeholder="Ej. Martes de doble sello antes de las 2:00 PM"
                    value={rules?.promoText ?? ""}
                    onChange={(e) => updateRules({ promoText: e.target.value })}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Horarios de atención">
                    <input
                      className={inputCls}
                      placeholder="Lun–Sáb 8:00 – 20:00"
                      value={rules?.hours ?? ""}
                      onChange={(e) => updateRules({ hours: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="WhatsApp del negocio (opcional)"
                    hint="Para que el cliente te escriba desde su tarjeta."
                  >
                    <input
                      className={inputCls}
                      placeholder="+52 81 1234 5678"
                      value={rules?.businessWhatsapp ?? ""}
                      onChange={(e) => updateRules({ businessWhatsapp: e.target.value })}
                    />
                  </Field>
                </div>

                {/* Editor de Mini-Menú (3 productos/servicios estrella) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="label-mono">Favoritos de la casa (Mini-Menú 3D)</span>
                    <span className="text-[11px] text-muted-foreground">
                      Hasta 3 productos o servicios
                    </span>
                  </div>
                  <div className="grid gap-2">
                    {[0, 1, 2].map((idx) => {
                      const list = rules?.menuHighlights ?? [];
                      const item = list[idx] ?? { name: "", price: "" };
                      const updateItem = (patch: { name?: string; price?: string }) => {
                        const next = [0, 1, 2].map((i) => ({
                          name: list[i]?.name ?? "",
                          price: list[i]?.price ?? "",
                        }));
                        next[idx] = { ...next[idx]!, ...patch };
                        updateRules({
                          menuHighlights: next.filter((m) => m.name.trim() || m.price.trim()),
                        });
                      };
                      return (
                        <div key={idx} className="grid grid-cols-[1fr_115px] gap-2">
                          <input
                            className={inputCls}
                            placeholder={`Producto / servicio #${idx + 1}`}
                            value={item.name}
                            onChange={(e) => updateItem({ name: e.target.value })}
                          />
                          <input
                            className={inputCls}
                            placeholder="$75 MXN"
                            value={item.price}
                            onChange={(e) => updateItem({ price: e.target.value })}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl border border-hairline bg-graphite/40">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-foreground">
                      Mostrar sello "Volum Stamply · by Volum"
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      Marca de agua discreta al pie de la tarjeta (Plan Básico / Viral).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={rules?.showWatermark !== false}
                    onChange={(e) => updateRules({ showWatermark: e.target.checked })}
                    className="size-5 accent-brand cursor-pointer rounded"
                  />
                </div>
              </div>

              {/* CONTROL DE CAJEROS & SEGURIDAD ANTIFRAUDE */}
              <div className="surface rounded-2xl p-6 space-y-5">
                <div className="flex items-center justify-between pb-2 border-b border-hairline">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-brand" />
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                      4. Control de Cajeros & Seguridad Antifraude
                    </span>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">
                    {staffList.length} cajeros
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">
                  Asigna un PIN individual a cada empleado o caja para que cada sello y canje quede
                  registrado a su nombre.
                </p>

                {/* Switch de requerir PIN en POS */}
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-hairline bg-graphite/40">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Lock className="size-4 text-brand" />
                      <span className="text-xs font-semibold text-foreground">
                        Bloquear Terminal POS con PIN
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Obliga a los cajeros a ingresar su PIN de 4 dígitos antes de sellar.
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rules?.requirePinForPos ?? false}
                      onChange={(e) => updateRules({ requirePinForPos: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-graphite peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
                  </label>
                </div>

                {/* Lista de Cajeros */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-muted-foreground uppercase">
                      Cajeros autorizados
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddCashier((v) => !v)}
                      className="text-xs font-semibold text-brand hover:underline flex items-center gap-1"
                    >
                      <Plus className="size-3" />
                      Agregar cajero
                    </button>
                  </div>

                  {showAddCashier && (
                    <form
                      onSubmit={handleAddCashier}
                      className="p-3 rounded-xl border border-brand/30 bg-brand/5 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Nombre del cajero (ej. Lucía P.)"
                          value={newCashierName}
                          onChange={(e) => setNewCashierName(e.target.value)}
                          className="h-9 px-3 rounded-lg border border-hairline bg-background text-xs text-foreground focus:outline-none focus:border-brand"
                        />
                        <input
                          type="password"
                          maxLength={4}
                          placeholder="PIN (4 dígitos)"
                          value={newCashierPin}
                          onChange={(e) => setNewCashierPin(e.target.value.replace(/[^0-9]/g, ""))}
                          className="h-9 px-3 rounded-lg border border-hairline bg-background text-xs text-foreground font-mono focus:outline-none focus:border-brand text-center tracking-widest"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddCashier(false)}
                          className="px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 rounded-md bg-brand text-brand-foreground text-xs font-semibold hover:bg-brand/90"
                        >
                          Guardar
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="divide-y divide-hairline rounded-xl border border-hairline bg-graphite/20 overflow-hidden">
                    {staffList.map((s) => (
                      <div key={s.id} className="flex items-center justify-between p-3">
                        <div className="flex items-center gap-2.5">
                          <div className="size-7 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold text-xs">
                            {s.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-foreground">{s.name}</div>
                            <div className="text-[10px] font-mono text-muted-foreground">
                              PIN: •••• (Configurado)
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveCashier(s.id)}
                          className="p-1 rounded text-muted-foreground hover:text-rose-400 transition-colors"
                          title="Eliminar cajero"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-foreground">
                        Enlace de Terminal Aislada para Cajeros
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Ábrelo en la tablet del mostrador: el cajero usa su PIN sin acceso a tu
                        panel Admin.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="hairline"
                      size="sm"
                      onClick={() => {
                        const code = ensurePosPairingCode();
                        const url =
                          typeof window !== "undefined"
                            ? `${window.location.origin}/pos?bizId=${encodeURIComponent(bizId)}&pair=${encodeURIComponent(code)}`
                            : "";
                        if (url && navigator.clipboard) {
                          navigator.clipboard.writeText(url);
                          toast.success("Enlace de Caja Aislada copiado", {
                            description: `Código de dispositivo: ${code}`,
                          });
                        }
                      }}
                    >
                      Copiar enlace POS
                    </Button>
                  </div>
                </div>
              </div>

              {/* ECONOMÍA DEL PROGRAMA: TICKET PROMEDIO Y BONO DE REFERIDOS */}
              <div className="surface rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                  <Sparkles className="size-4 text-brand" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                    2.5. Economía, ROI y Referidos Bilaterales
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Ticket promedio (MXN)"
                    hint="Se usa para calcular tus ventas retenidas y ROI en el Resumen."
                  >
                    <input
                      type="number"
                      min={10}
                      max={50000}
                      className={inputCls}
                      value={rules?.avgTicketMxn ?? 110}
                      onChange={(e) =>
                        updateRules({ avgTicketMxn: Math.max(10, Number(e.target.value) || 0) })
                      }
                    />
                  </Field>

                  <Field
                    label="Bono por referir a un amigo (sellos)"
                    hint="Sellos extra al cliente cuando su invitado recibe su primer sello en caja."
                  >
                    <select
                      className={inputCls}
                      value={rules?.referralBonusStamps ?? 1}
                      onChange={(e) => updateRules({ referralBonusStamps: Number(e.target.value) })}
                    >
                      <option value={0}>Desactivado (0 sellos)</option>
                      <option value={1}>+1 sello de recompensa (Recomendado)</option>
                      <option value={2}>+2 sellos de recompensa</option>
                    </select>
                  </Field>
                </div>
              </div>

              {/* NOTIFICACIONES Y WHATSAPP */}
              <div className="surface rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                  <MessageCircle className="size-4 text-emerald-500" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                    3. Notificaciones por WhatsApp
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">
                  Al sellar en el POS o desde el listado de pases, puedes enviar el comprobante de
                  sellos directamente al WhatsApp de tu cliente sin costo de mensajería.
                </p>

                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
                    <ShieldCheck className="size-4" />
                    <span>Mensaje automático preconfigurado</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed font-mono">
                    "¡Hola Carlos! Acumulaste un nuevo sello en {rules?.venue || "tu negocio"}.
                    Progreso: 6/{rules?.goal || 8}. ¡Solo te faltan 2 para tu{" "}
                    {rules?.reward || "premio"}!"
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Vista previa en vivo */}
        <div className="grid gap-3 self-start lg:sticky lg:top-20">
          <div className="flex items-center justify-between">
            <span className="label-mono">Vista previa 3D en tiempo real</span>
            <span className="text-[10px] font-mono text-muted-foreground">
              Toca "Info ↻" para girar
            </span>
          </div>
          <WalletPass
            preset={preset}
            rules={rules}
            stamps={balanceOf(HERO_CUSTOMER_ID).stamps}
            customer={hero}
            serial={passSerial(bizId, HERO_CUSTOMER_ID)}
            className="w-full max-w-full"
          />
        </div>
      </div>
    </div>
  );
}
