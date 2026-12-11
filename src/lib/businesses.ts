import {
  Coffee,
  Dumbbell,
  Flower2,
  PawPrint,
  Scissors,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export type BizId = "coffee" | "barber" | "gym" | "spa" | "boutique" | "vet" | (string & {});

export const STAMP_GOAL_OPTIONS = [5, 6, 8, 10] as const;
export type StampGoal = (typeof STAMP_GOAL_OPTIONS)[number];

export type StampIconKey =
  | "auto"
  | "coffee"
  | "scissors"
  | "food"
  | "dumbbell"
  | "flower"
  | "paw"
  | "bag"
  | "star"
  | "sparkles";

export const STAMP_ICON_OPTIONS: { key: StampIconKey; label: string; icon: LucideIcon }[] = [
  { key: "auto", label: "Auto (giro)", icon: Store },
  { key: "coffee", label: "Café", icon: Coffee },
  { key: "scissors", label: "Tijera", icon: Scissors },
  { key: "food", label: "Comida", icon: UtensilsCrossed },
  { key: "dumbbell", label: "Fitness", icon: Dumbbell },
  { key: "flower", label: "Spa", icon: Flower2 },
  { key: "paw", label: "Mascota", icon: PawPrint },
  { key: "bag", label: "Tienda", icon: ShoppingBag },
  { key: "star", label: "Estrella", icon: Star },
  { key: "sparkles", label: "VIP", icon: Sparkles },
];

export function resolveStampIcon(key: StampIconKey | undefined, fallback: LucideIcon): LucideIcon {
  if (!key || key === "auto") return fallback;
  return STAMP_ICON_OPTIONS.find((o) => o.key === key)?.icon ?? fallback;
}

export interface MenuHighlight {
  name: string;
  price: string;
}

export interface BusinessPreset {
  id: BizId;
  category: string;
  short: string;
  venue: string;
  city: string;
  unit: string;
  unitPlural: string;
  reward: string;
  goal: StampGoal;
  icon: LucideIcon;
  /** Google Maps Place ID — demo values, replace with the real one in Reglas. */
  placeId: string;
  about?: string;
  promoText?: string;
  hours?: string;
  menuHighlights?: MenuHighlight[];
}

export const BUSINESSES: Record<string, BusinessPreset> = {
  coffee: {
    id: "coffee",
    category: "Cafetería de Especialidad",
    short: "Cafetería",
    venue: "Tueste Norte",
    city: "Monterrey, N.L.",
    unit: "Consumo",
    unitPlural: "Consumos",
    reward: "Cold Brew gratis",
    goal: 8,
    icon: Coffee,
    placeId: "ChIJ-demo-tueste-norte",
    about: "Café de especialidad tostado en lotes pequeños con panadería artesanal diaria.",
    promoText: "Martes de doble sello en bebidas frías antes de las 2:00 PM.",
    hours: "Lun–Sáb 7:30 – 21:00 · Dom 9:00 – 19:00",
    menuHighlights: [
      { name: "Cold Brew Tueste Casa", price: "$75 MXN" },
      { name: "Flat White Oat", price: "$68 MXN" },
      { name: "Croissant de Almendra", price: "$59 MXN" },
    ],
  },
  barber: {
    id: "barber",
    category: "Barbería & Grooming Club",
    short: "Barbería",
    venue: "Navaja & Co.",
    city: "CDMX, Roma Nte.",
    unit: "Corte",
    unitPlural: "Cortes",
    reward: "Afeitado con toalla caliente",
    goal: 6,
    icon: Scissors,
    placeId: "ChIJ-demo-navaja-co",
    about: "Barbería clásica y grooming masculino con atención personalizada y ritual de toalla caliente.",
    promoText: "Bebida de cortesía incluida en cada servicio completo.",
    hours: "Mar–Sáb 10:00 – 20:30 · Dom 11:00 – 17:00",
    menuHighlights: [
      { name: "Corte Clásico + Styling", price: "$320 MXN" },
      { name: "Ritual Barba Toalla Caliente", price: "$240 MXN" },
      { name: "Combo Corte & Barba", price: "$490 MXN" },
    ],
  },
  gym: {
    id: "gym",
    category: "Fitness Studio & Gym",
    short: "Fitness",
    venue: "Forja Studio",
    city: "Guadalajara, Jal.",
    unit: "Sesión",
    unitPlural: "Sesiones",
    reward: "Shake de proteína pro",
    goal: 10,
    icon: Dumbbell,
    placeId: "ChIJ-demo-forja-studio",
    about: "Estudio de entrenamiento funcional, fuerza y acondicionamiento en grupos reducidos.",
    promoText: "Trae un invitado los viernes completamente gratis.",
    hours: "Lun–Vie 6:00 – 22:00 · Sáb 8:00 – 16:00",
    menuHighlights: [
      { name: "Clase Funcional 50 min", price: "$220 MXN" },
      { name: "Shake Proteína Isolatada", price: "$95 MXN" },
      { name: "Evaluación InBody", price: "$150 MXN" },
    ],
  },
  spa: {
    id: "spa",
    category: "Spa & Wellness Lounge",
    short: "Spa",
    venue: "Bruma Spa",
    city: "Querétaro, Qro.",
    unit: "Tratamiento",
    unitPlural: "Tratamientos",
    reward: "Masaje de 35 min",
    goal: 5,
    icon: Flower2,
    placeId: "ChIJ-demo-bruma-spa",
    about: "Espacio de bienestar integral especializado en masajes terapéuticos y cuidado facial.",
    promoText: "Aromaterapia personalizada sin costo en tu visita.",
    hours: "Mar–Dom 10:00 – 20:00",
    menuHighlights: [
      { name: "Masaje Descontracturante", price: "$780 MXN" },
      { name: "Facial Hidratante Glow", price: "$690 MXN" },
      { name: "Circuito Termal 60 min", price: "$550 MXN" },
    ],
  },
  boutique: {
    id: "boutique",
    category: "Boutique & Retail",
    short: "Boutique",
    venue: "Atelier Lumen",
    city: "Puebla, Pue.",
    unit: "Compra",
    unitPlural: "Compras",
    reward: "Cupón de $300 MXN",
    goal: 8,
    icon: ShoppingBag,
    placeId: "ChIJ-demo-atelier-lumen",
    about: "Boutique de diseño independiente con piezas seleccionadas y ediciones limitadas.",
    promoText: "Envío local gratis en compras mayores a $1,200 MXN.",
    hours: "Lun–Sáb 11:00 – 20:00",
    menuHighlights: [
      { name: "Colección Cápsula Lino", price: "Desde $890 MXN" },
      { name: "Tote Bag Edición Limitada", price: "$420 MXN" },
      { name: "Gift Card Digital", price: "Desde $500 MXN" },
    ],
  },
  vet: {
    id: "vet",
    category: "Veterinaria & Pet Care",
    short: "Veterinaria",
    venue: "Huella Clínica",
    city: "Mérida, Yuc.",
    unit: "Baño",
    unitPlural: "Baños",
    reward: "Spa canino",
    goal: 6,
    icon: PawPrint,
    placeId: "ChIJ-demo-huella-clinica",
    about: "Clínica veterinaria y estética canina enfocada en el cuidado preventivo y trato amoroso.",
    promoText: "Corte de uñas de cortesía en cada baño medicado.",
    hours: "Lun–Sáb 9:00 – 19:00",
    menuHighlights: [
      { name: "Baño + Cepillado Raza Chica", price: "$280 MXN" },
      { name: "Consulta Preventiva", price: "$380 MXN" },
      { name: "Paquete Vacunación Anual", price: "$950 MXN" },
    ],
  },
};

export const BIZ_ORDER: string[] = ["coffee", "barber", "gym", "spa", "boutique", "vet"];

export function getCategoryIcon(category?: string): LucideIcon {
  if (!category) return Store;
  const c = category.toLowerCase();
  if (c.includes("café") || c.includes("cafe") || c.includes("panad")) return Coffee;
  if (c.includes("vet") || c.includes("pet") || c.includes("canin")) return PawPrint;
  if (c.includes("barb") || c.includes("corte") || c.includes("estil")) return Scissors;
  if (c.includes("gym") || c.includes("fit") || c.includes("fuerza")) return Dumbbell;
  if (c.includes("spa") || c.includes("bienestar") || c.includes("masaj")) return Flower2;
  if (c.includes("bout") || c.includes("tiend") || c.includes("retail")) return ShoppingBag;
  if (c.includes("rest") || c.includes("taco") || c.includes("comid")) return UtensilsCrossed;
  return Store;
}

export function getBusinessPreset(
  bizId: string,
  rules?: { venue?: string; goal?: number; unit?: string; unitPlural?: string; reward?: string; placeId?: string },
  fallbackCategory?: string
): BusinessPreset {
  if (BUSINESSES[bizId]) {
    return BUSINESSES[bizId];
  }
  const venue = rules?.venue || "Mi Negocio";
  const category = fallbackCategory || "Comercio Local";
  return {
    id: bizId as BizId,
    category,
    short: venue.split(" ")[0] || "Negocio",
    venue,
    city: "México",
    unit: rules?.unit || "Consumo",
    unitPlural: rules?.unitPlural || "Consumos",
    reward: rules?.reward || "Premio de Fidelidad",
    goal: (rules?.goal as StampGoal) || 8,
    icon: getCategoryIcon(category),
    placeId: rules?.placeId || `ChIJ-${bizId}`,
  };
}

export function reviewUrl(placeId: string) {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

export function mapsUrl(placeId: string) {
  return `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}`;
}
