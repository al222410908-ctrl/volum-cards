import {
  Coffee,
  Dumbbell,
  Flower2,
  PawPrint,
  Scissors,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";

export type BizId = "coffee" | "barber" | "gym" | "spa" | "boutique" | "vet";

export const STAMP_GOAL_OPTIONS = [5, 6, 8, 10] as const;
export type StampGoal = (typeof STAMP_GOAL_OPTIONS)[number];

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
}

export const BUSINESSES: Record<BizId, BusinessPreset> = {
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
  },
};

export const BIZ_ORDER: BizId[] = ["coffee", "barber", "gym", "spa", "boutique", "vet"];

export function reviewUrl(placeId: string) {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

export function mapsUrl(placeId: string) {
  return `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}`;
}
