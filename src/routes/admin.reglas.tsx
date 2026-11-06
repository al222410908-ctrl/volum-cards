import { createFileRoute, Link } from "@tanstack/react-router";
import {
  KeyRound,
  Lock,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/volum/admin-bits";
import { WalletPass } from "@/components/volum/WalletPass";
import { STAMP_GOAL_OPTIONS } from "@/lib/businesses";
import { HERO_CUSTOMER_ID, customerById, passSerial, type StaffMember, useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/reglas")({
  head: () => ({
    meta: [
      { title: "Reglas de lealtad — Panel VolumCards" },
      { name: "description", content: "Define nombre del negocio, meta de sellos, unidad, cajeros con PIN y premio." },
      { property: "og:title", content: "Reglas de lealtad — Panel VolumCards" },
      { property: "og:description", content: "Diseña tu programa de sellos y administra tus cajeros." },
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
  const { rules, updateRules, preset, balanceOf, bizId, resetDemo } = useVolum();
  const hero = customerById(HERO_CUSTOMER_ID)!;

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
            <Button
              variant="hairline"
              size="sm"
              onClick={() => {
                resetDemo();
                toast("Datos de demostración restaurados");
              }}
            >
              <RotateCcw className="size-3.5" /> Restaurar demo
            </Button>
          </div>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          {/* Formulario Principal de Reglas */}
          <form className="surface grid gap-6 rounded-2xl p-6" onSubmit={(e) => e.preventDefault()}>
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
              <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Meta de sellos">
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

          {/* CONTROL DE CAJEROS & SEGURIDAD ANTIFRAUDE */}
          <div className="surface rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-2 border-b border-hairline">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-brand" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                  2. Control de Cajeros & Seguridad Antifraude
                </span>
              </div>
              <span className="text-xs font-mono text-muted-foreground">{staffList.length} cajeros</span>
            </div>

            <p className="text-xs text-muted-foreground">
              Asigna un PIN individual a cada empleado o caja para que cada sello y canje quede registrado a su nombre.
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
                <span className="text-[11px] font-mono text-muted-foreground uppercase">Cajeros autorizados</span>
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
              Al sellar en el POS o desde el listado de pases, puedes enviar el comprobante de sellos directamente al WhatsApp de tu cliente sin costo de mensajería.
            </p>

            <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
                <ShieldCheck className="size-4" />
                <span>Mensaje automático preconfigurado</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed font-mono">
                "¡Hola Carlos! Acumulaste un nuevo sello en {rules?.venue || "tu negocio"}. Progreso: 6/{rules?.goal || 8}. ¡Solo te faltan 2 para tu {rules?.reward || "premio"}!"
              </p>
            </div>
          </div>
        </div>

        {/* Vista previa en vivo */}
        <div className="grid gap-3">
          <span className="label-mono">Vista previa en tiempo real</span>
          <WalletPass
            preset={preset}
            rules={rules}
            balance={balanceOf(HERO_CUSTOMER_ID)}
            customer={hero}
            serial={passSerial(bizId, HERO_CUSTOMER_ID)}
            className="w-full max-w-full"
          />
        </div>
      </div>
    </div>
  );
}
