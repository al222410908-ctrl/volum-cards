import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/volum/admin-bits";
import { useNow } from "@/hooks/use-now";
import { isComplete } from "@/lib/loyalty";
import { sfx } from "@/lib/sound";
import { CUSTOMERS, ago, passSerial, useVolum } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/pases")({
  head: () => ({
    meta: [
      { title: "Clientes y pases — Panel VolumCards" },
      { name: "description", content: "Libro mayor de clientes: balance de sellos, premios y última visita." },
      { property: "og:title", content: "Clientes y pases — Panel VolumCards" },
      { property: "og:description", content: "Consulta y ajusta los sellos de cada cliente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Passes,
});

function Passes() {
  const { rules, balanceOf, bizId, stamp } = useVolum();
  const now = useNow(30_000);
  const [q, setQ] = useState("");
  const [flash, setFlash] = useState<string | null>(null);

  const rows = useMemo(
    () => CUSTOMERS.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q)),
    [q],
  );

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        kicker={`${rules.venue} · ${CUSTOMERS.length} pases`}
        title="Clientes & Pases"
        aside={
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar cliente"
              aria-label="Buscar cliente"
              className="h-10 w-full rounded-lg border border-hairline bg-graphite pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30"
            />
          </div>
        }
      />

      <div className="mt-6 overflow-x-auto rounded-2xl border border-hairline">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-hairline bg-graphite text-left">
              {["Cliente", "Teléfono", "Balance", "Premios", "Última visita", ""].map((h) => (
                <th key={h} className="label-mono px-4 py-3 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {rows.map((c) => {
              const b = balanceOf(c.id);
              const full = isComplete(b.stamps, rules.goal);
              return (
                <tr key={c.id} className={cn("transition-colors", flash === c.id && "bg-graphite-2")}>
                  <td className="px-4 py-3">
                    <div className="font-medium">{c.name}</div>
                    <div className="label-mono">{passSerial(bizId, c.id)} · {c.tier}</div>
                  </td>
                  <td className="num whitespace-nowrap px-4 py-3 text-muted-foreground">{c.phone}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="num w-12">
                        {b.stamps}/{rules.goal}
                      </span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: rules.goal }, (_, i) => (
                          <span key={i} className={cn("h-3 w-1.5 rounded-[1px]", i < b.stamps ? (full ? "bg-gold" : "bg-brand") : "bg-graphite-2")} />
                        ))}
                      </div>
                    </div>
                  </td>
                  <td className="num px-4 py-3">{b.redeemed}</td>
                  <td className="px-4 py-3 text-muted-foreground">{ago(b.lastVisit, now)}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="hairline"
                      size="sm"
                      disabled={full}
                      onClick={() => {
                        const res = stamp(c.id, "admin");
                        if (res.ok) {
                          sfx.stamp();
                          setFlash(c.id);
                          setTimeout(() => setFlash(null), 500);
                        }
                      }}
                    >
                      {full ? "Listo para canjear" : (<><Plus /> Sello</>)}
                    </Button>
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
