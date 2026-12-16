import { createFileRoute } from "@tanstack/react-router";
import { Cake, Download, MessageCircle, Plus, Search, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/volum/admin-bits";
import { useNow } from "@/hooks/use-now";
import { computeCustomerTier, isComplete } from "@/lib/loyalty";
import { sfx } from "@/lib/sound";
import { supabase } from "@/lib/supabase";
import {
  ago,
  getAllCustomers,
  getWhatsAppBirthdayUrl,
  getWhatsAppLoyaltyUrl,
  getWhatsAppReactivationUrl,
  passSerial,
  useVolum,
  type Customer,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/pases")({
  head: () => ({
    meta: [
      { title: "Clientes y pases — Panel Volum Stamply" },
      {
        name: "description",
        content: "Libro mayor de clientes: balance de sellos, premios y última visita.",
      },
      { property: "og:title", content: "Clientes y pases — Panel Volum Stamply" },
      { property: "og:description", content: "Consulta y ajusta los sellos de cada cliente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Passes,
});

type FilterType = "all" | "ready" | "inactive" | "birthday";

function Passes() {
  const { rules, balances = {}, balanceOf, bizId, stamp, plan } = useVolum();
  const now = useNow(30_000);
  const [q, setQ] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>("all");
  const [supabaseCustomers, setSupabaseCustomers] = useState<Customer[]>([]);
  const currentMonthStr = String(new Date().getMonth() + 1).padStart(2, "0");

  const tenantCustomerIdsKey = useMemo(() => Object.keys(balances).sort().join(","), [balances]);

  useEffect(() => {
    const ids = tenantCustomerIdsKey ? tenantCustomerIdsKey.split(",") : [];
    if (ids.length === 0) {
      setSupabaseCustomers([]);
      return;
    }

    supabase
      .from("customers")
      .select("*")
      .in("id", ids)
      .then(({ data, error }) => {
        if (!error && data) {
          setSupabaseCustomers(data as Customer[]);
        }
      })
      .catch(() => {});
  }, [tenantCustomerIdsKey]);

  const allAvailableCustomers = useMemo(() => {
    const allowedIds = new Set(Object.keys(balances));
    const local = getAllCustomers().filter((c) => allowedIds.has(c.id));
    const map = new Map<string, Customer>();
    local.forEach((c) => map.set(c.id, c));
    supabaseCustomers.forEach((c) => {
      if (allowedIds.has(c.id)) map.set(c.id, c);
    });
    return Array.from(map.values());
  }, [supabaseCustomers, balances]);

  const goal = rules?.goal || 8;
  const venue = rules?.venue || "Mi Negocio";
  const reward = rules?.reward || "Premio de fidelidad";
  const unitPlural = rules?.unitPlural || "Consumos";

  const rows = useMemo(() => {
    let list = allAvailableCustomers.filter(
      (c) => c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q),
    );

    if (filter === "ready") {
      list = list.filter((c) => {
        const b = balanceOf(c.id);
        return isComplete(b.stamps, goal);
      });
    } else if (filter === "inactive") {
      list = list.filter((c) => {
        const b = balanceOf(c.id);
        // Más de 14 días sin visita o sin sellos recientes
        const diffDays = now ? (now - b.lastVisit) / (1000 * 60 * 60 * 24) : 0;
        return diffDays > 14;
      });
    } else if (filter === "birthday") {
      list = list.filter((c) => c.birthday?.startsWith(`${currentMonthStr}-`));
    }

    return list;
  }, [allAvailableCustomers, q, filter, balanceOf, goal, now, currentMonthStr]);

  const handleExportCsv = () => {
    if (!plan.canExportCsv) {
      toast.error("Función de Plan Emprendedor Pro", {
        description: "Activa tu plan Pro o Growth en Plan y Cobros para exportar tu base en CSV.",
      });
      return;
    }
    const headers = [
      "Serial",
      "Nombre",
      "Telefono",
      "Nivel",
      "Cumpleanos",
      "Sellos",
      "Meta",
      "Canjes",
    ];
    const csvRows = [
      headers.join(","),
      ...rows.map((c) => {
        const b = balanceOf(c.id);
        const tier = computeCustomerTier(b);
        return [
          passSerial(bizId, c.id),
          `"${(c.name || "").replace(/"/g, '""')}"`,
          `"${(c.phone || "").replace(/"/g, '""')}"`,
          tier,
          c.birthday || "",
          b.stamps,
          goal,
          b.redeemed,
        ].join(",");
      }),
    ];
    const blob = new Blob(["\uFEFF" + csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clientes-${bizId}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exportados ${rows.length} clientes a CSV`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead
        kicker={`${venue} · ${allAvailableCustomers.length} pases registrados`}
        title="Clientes & Pases de Lealtad"
        aside={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por nombre o teléfono"
                aria-label="Buscar cliente"
                className="h-10 w-full rounded-lg border border-hairline bg-obsidian pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30"
              />
            </div>
            <Button
              type="button"
              variant="hairline"
              size="default"
              onClick={handleExportCsv}
              className="h-10 text-xs gap-1.5"
            >
              <Download className="size-3.5" /> CSV
            </Button>
          </div>
        }
      />

      {/* Filtros rápidos de clientes */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
            filter === "all"
              ? "border-brand bg-brand text-brand-foreground shadow-sm"
              : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
          }`}
        >
          Todos ({allAvailableCustomers.length})
        </button>

        <button
          type="button"
          onClick={() => setFilter("ready")}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
            filter === "ready"
              ? "border-amber-500 bg-amber-500 text-slate-950 font-bold shadow-sm"
              : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sparkles className="size-3.5" />
          <span>Listos para Canje</span>
        </button>

        <button
          type="button"
          onClick={() => setFilter("inactive")}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
            filter === "inactive"
              ? "border-emerald-500 bg-emerald-500/20 text-emerald-400 font-bold shadow-sm"
              : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
          }`}
        >
          <MessageCircle className="size-3.5 text-emerald-500" />
          <span>Campaña Reactivación WhatsApp (+14d)</span>
        </button>

        <button
          type="button"
          onClick={() => setFilter("birthday")}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
            filter === "birthday"
              ? "border-pink-500 bg-pink-500/20 text-pink-400 font-bold shadow-sm"
              : "border-hairline bg-graphite text-muted-foreground hover:text-foreground"
          }`}
        >
          <Cake className="size-3.5 text-pink-500" />
          <span>Cumpleañeros del mes</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-hairline bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-hairline bg-obsidian text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Teléfono</th>
              <th className="px-4 py-3">Sellos</th>
              <th className="px-4 py-3">Canjes</th>
              <th className="px-4 py-3">Última visita</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {rows.map((c) => {
              const b = balanceOf(c.id);
              const full = isComplete(b.stamps, goal);
              const isFlashing = flash === c.id;
              const isInactive = now ? (now - b.lastVisit) / (1000 * 60 * 60 * 24) > 14 : false;
              const isBirthdayMonth = Boolean(c.birthday?.startsWith(`${currentMonthStr}-`));
              const computedTier = computeCustomerTier(b);

              // Generar URL de WhatsApp según cumpleaños, reactivación o seguimiento normal
              const waUrl =
                filter === "birthday" || isBirthdayMonth
                  ? getWhatsAppBirthdayUrl({
                      phone: c.phone,
                      customerName: c.name,
                      venue,
                      reward,
                    })
                  : isInactive
                    ? getWhatsAppReactivationUrl({
                        phone: c.phone,
                        customerName: c.name,
                        venue,
                        stamps: b.stamps,
                        goal,
                        reward,
                        unitPlural,
                      })
                    : getWhatsAppLoyaltyUrl({
                        phone: c.phone,
                        customerName: c.name,
                        venue,
                        stamps: b.stamps,
                        goal,
                        reward,
                        unitPlural,
                      });

              return (
                <tr
                  key={c.id}
                  className={cn(
                    "transition-colors hover:bg-graphite/40",
                    isFlashing && "bg-brand/10",
                  )}
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">{c.name}</div>
                    <div className="label-mono flex items-center gap-1.5">
                      <span>{passSerial(bizId, c.id)}</span>
                      <span>•</span>
                      <span className="text-muted-foreground">{computedTier}</span>
                      {isBirthdayMonth && (
                        <span className="px-1.5 py-0.2 rounded bg-pink-500/15 text-pink-500 text-[10px] font-mono">
                          🎂 Cumple {c.birthday}
                        </span>
                      )}
                      {isInactive && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-500 text-[10px] font-mono">
                          Inactivo
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="num whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {c.phone}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="num w-12 font-semibold">
                        {b.stamps}/{goal}
                      </span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: goal }, (_, i) => (
                          <span
                            key={i}
                            className={cn(
                              "h-3 w-1.5 rounded-[1px]",
                              i < b.stamps ? (full ? "bg-gold" : "bg-brand") : "bg-graphite-2",
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  </td>
                  <td className="num px-4 py-3">{b.redeemed}</td>
                  <td className="px-4 py-3 text-muted-foreground">{ago(b.lastVisit, now)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Botón WhatsApp */}
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2 py-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-1 transition-colors"
                        title={
                          isInactive
                            ? "Enviar recordatorio de reactivación"
                            : "Enviar estado de sellos por WhatsApp"
                        }
                      >
                        <MessageCircle className="size-3" />
                        <span>{isInactive ? "Reactivar" : "WhatsApp"}</span>
                      </a>

                      {/* Botón +1 Sello */}
                      <Button
                        variant="hairline"
                        size="sm"
                        disabled={full}
                        onClick={() => {
                          const res = stamp(c.id, "admin");
                          if (res.ok) {
                            sfx.stamp();
                            setFlash(c.id);
                            setTimeout(() => setFlash(null), 450);
                          }
                        }}
                        className="h-7 px-2.5 text-xs font-semibold"
                      >
                        <Plus className="size-3 mr-0.5" /> 1 Sello
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
