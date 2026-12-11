import { createFileRoute, useNavigate } from "@tanstack/react-router";
import confetti from "canvas-confetti";
import {
  Check,
  Coffee,
  Dumbbell,
  Flower2,
  PawPrint,
  PlusCircle,
  Scissors,
  ShoppingBag,
  Sparkles,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { STAMP_GOAL_OPTIONS, type StampGoal } from "@/lib/businesses";
import { useVolum } from "@/lib/store";

export const Route = createFileRoute("/admin/nuevo-negocio")({
  head: () => ({
    meta: [
      { title: "Registrar Nuevo Negocio — VolumCards" },
      { name: "description", content: "Crea un nuevo programa de lealtad digital para tu negocio en 60 segundos." },
    ],
  }),
  component: NuevoNegocioPage,
});

const CATEGORIES = [
  { id: "coffee", label: "Cafetería & Panadería", icon: Coffee, unit: "Consumo", unitPlural: "Consumos", reward: "1 Café de la Casa Gratis" },
  { id: "barber", label: "Barbería & Estilo", icon: Scissors, unit: "Corte", unitPlural: "Cortes", reward: "1 Afeitado con Toalla Caliente" },
  { id: "restaurant", label: "Restaurante / Tacos", icon: UtensilsCrossed, unit: "Visita", unitPlural: "Visitas", reward: "1 Postre o Entrada de Cortesía" },
  { id: "gym", label: "Fitness & Gimnasio", icon: Dumbbell, unit: "Clase", unitPlural: "Clases", reward: "1 Shake de Proteína Pro" },
  { id: "spa", label: "Spa & Cosmetología", icon: Flower2, unit: "Sesión", unitPlural: "Sesiones", reward: "1 Masaje Facial de 30 min" },
  { id: "retail", label: "Boutique & Tienda", icon: ShoppingBag, unit: "Compra", unitPlural: "Compras", reward: "Cupón de $300 MXN en Tienda" },
  { id: "vet", label: "Veterinaria & Pet Care", icon: PawPrint, unit: "Baño", unitPlural: "Baños", reward: "1 Spa Canino & Desparasitación" },
];

function NuevoNegocioPage() {
  const navigate = useNavigate();
  const { setBiz, updateRules } = useVolum();

  const [selectedCat, setSelectedCat] = useState(CATEGORIES[0]);
  const [venue, setVenue] = useState("");
  const [city, setCity] = useState("Monterrey, N.L.");
  const [about, setAbout] = useState("");
  const [goal, setGoal] = useState<StampGoal>(8);
  const [unit, setUnit] = useState(CATEGORIES[0].unit);
  const [unitPlural, setUnitPlural] = useState(CATEGORIES[0].unitPlural);
  const [reward, setReward] = useState(CATEGORIES[0].reward);
  const [placeId, setPlaceId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdBiz, setCreatedBiz] = useState<{ bizId: string; venue: string } | null>(null);

  const handleCategoryChange = (cat: (typeof CATEGORIES)[0]) => {
    setSelectedCat(cat);
    setUnit(cat.unit);
    setUnitPlural(cat.unitPlural);
    setReward(cat.reward);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venue.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/create-biz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venue: venue.trim(),
          category: selectedCat.label,
          city,
          unit,
          unitPlural,
          reward,
          goal,
          placeId: placeId.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (data?.ok && data.business) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        setCreatedBiz({ bizId: data.business.bizId, venue: data.business.rules.venue });
        // Cambiar comercio activo en el frontend
        setBiz(data.business.bizId as any);
        const defaultAbout =
          about.trim() ||
          `${venue.trim()} — ${selectedCat.label} en ${city}. Programa oficial de lealtad digital.`;
        updateRules({ about: defaultAbout, city });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl space-y-6">
      {/* Cabecera */}
      <div className="pb-4 border-b border-hairline">
        <div className="flex items-center gap-2">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
            Alta de Nuevo Negocio
          </h1>
          <span className="label-mono px-2 py-0.5 rounded-full bg-brand/10 text-brand border border-brand/20">
            Paso a Paso
          </span>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Configura un nuevo programa de fidelización digital. Se generará automáticamente tu tarjeta PWA, terminal POS y kit de mostrador.
        </p>
      </div>

      {createdBiz ? (
        /* Pantalla de Éxito */
        <div className="p-8 rounded-2xl border border-brand/30 bg-brand/5 text-center space-y-5 animate-in fade-in duration-300">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-brand/20 border border-brand/30 flex items-center justify-center text-brand shadow-lg">
            <Sparkles className="size-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">
              ¡{createdBiz.venue} fue creado con éxito! 🎉
            </h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              Tu programa de lealtad ya está activo en la base de datos y listo para que tus clientes comiencen a acumular sellos.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button
              type="button"
              onClick={() => navigate({ to: "/admin/kit" as any })}
              className="w-full sm:w-auto bg-brand text-brand-foreground font-semibold"
            >
              Descargar Kit de Mostrador (PDF)
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigate({ to: "/card" })}
              className="w-full sm:w-auto"
            >
              Ver Tarjeta Digital PWA
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigate({ to: "/pos" })}
              className="w-full sm:w-auto"
            >
              Abrir Terminal POS
            </Button>
          </div>
        </div>
      ) : (
        /* Formulario de Alta */
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-5 rounded-2xl border border-hairline bg-graphite p-6">
            {/* Paso 1: Giro / Categoría */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                1. Selecciona el Giro de tu Negocio
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CATEGORIES.map((cat) => {
                  const CatIcon = cat.icon;
                  const isSelected = cat.id === selectedCat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                        isSelected
                          ? "border-brand bg-brand/10 text-foreground font-semibold"
                          : "border-hairline bg-graphite-2 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <CatIcon className="size-5 mb-2 text-brand" />
                      <span className="text-xs leading-tight block font-medium">{cat.label.split(" ")[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Paso 2: Identidad del Comercio */}
            <div className="space-y-3 pt-4 border-t border-hairline">
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                2. Información del Local
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Nombre del Negocio *</span>
                  <input
                    type="text"
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="ej. Tacos El Pastor, Bella Donna Spa"
                    className="w-full bg-background border border-hairline rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Ciudad / Sucursal</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="ej. CDMX, Roma Nte."
                    className="w-full bg-background border border-hairline rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-brand"
                  />
                </div>
              </div>
            </div>

            {/* Paso 3: Reglas de Fidelización */}
            <div className="space-y-3 pt-4 border-t border-hairline">
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                3. Reglas de Lealtad y Recompensa
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Meta de Sellos</span>
                  <div className="flex gap-1.5">
                    {STAMP_GOAL_OPTIONS.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setGoal(num)}
                        className={`flex-1 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                          goal === num
                            ? "bg-brand text-brand-foreground border-brand"
                            : "bg-graphite-2 border-hairline text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Unidad en singular</span>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="ej. Café, Corte, Taco"
                    className="w-full bg-background border border-hairline rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Unidad en plural</span>
                  <input
                    type="text"
                    value={unitPlural}
                    onChange={(e) => setUnitPlural(e.target.value)}
                    placeholder="ej. Cafés, Cortes, Tacos"
                    className="w-full bg-background border border-hairline rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <span className="text-xs text-muted-foreground">Premio al completar los {goal} sellos *</span>
                <input
                  type="text"
                  required
                  value={reward}
                  onChange={(e) => setReward(e.target.value)}
                  placeholder="ej. 1 Orden de Tacos al Pastor Gratis"
                  className="w-full bg-background border border-hairline rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-brand font-medium"
                />
              </div>

              <div className="space-y-1 pt-1">
                <span className="text-xs text-muted-foreground">Acerca de tu negocio (aparece al girar la tarjeta 3D)</span>
                <textarea
                  rows={2}
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder={`Ej. ${selectedCat.label} con atención personalizada y productos frescos todos los días.`}
                  className="w-full bg-background border border-hairline rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand"
                />
              </div>

              <div className="space-y-1 pt-1">
                <span className="text-xs text-muted-foreground">Google Maps Place ID (Opcional para Reseñas)</span>
                <input
                  type="text"
                  value={placeId}
                  onChange={(e) => setPlaceId(e.target.value)}
                  placeholder="ChIJ... (se usará para canalizar reseñas de 5 estrellas)"
                  className="w-full bg-background border border-hairline rounded-lg px-3 py-1.5 text-xs font-mono text-foreground focus:outline-none"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || !venue.trim()}
              className="w-full py-3 bg-brand text-brand-foreground hover:bg-brand/90 font-bold text-sm shadow-md"
            >
              {isSubmitting ? "Creando Programa..." : "Crear Programa de Lealtad"}
            </Button>
          </div>

          {/* Vista Previa en Vivo */}
          <div className="space-y-4">
            <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block font-bold">
              Vista Previa de tu Tarjeta
            </span>

            <div className="rounded-2xl border border-hairline bg-card p-5 shadow-xl space-y-4 text-center">
              <div className="w-10 h-10 mx-auto rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand shadow">
                <selectedCat.icon className="size-5" />
              </div>

              <div>
                <h3 className="font-extrabold text-base text-foreground tracking-tight">
                  {venue || "Nombre de tu Negocio"}
                </h3>
                <span className="text-[10px] font-mono text-muted-foreground">
                  {selectedCat.label} • {city}
                </span>
              </div>

              <div className="p-3 bg-graphite rounded-xl border border-hairline text-xs space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-mono block">Premio al completar {goal} {unitPlural}:</span>
                <span className="font-bold text-amber-600 dark:text-amber-400 block">{reward || "Premio de cortesía"}</span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {Array.from({ length: goal }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-lg border border-dashed border-hairline bg-obsidian flex items-center justify-center text-[10px] font-mono text-muted-foreground"
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
