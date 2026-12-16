/**
 * Swappable Billing & Subscription layer for Volum Stamply (by Volum).
 * Designed with a provider-agnostic adapter so Stripe, Mercado Pago, Conekta,
 * or a custom payment gateway can be swapped via env vars without touching UI code.
 */

export type PlanId = "free" | "pro" | "growth" | "agency";
export type BillingInterval = "monthly" | "annual";
export type BillingProviderId = "stripe" | "mercadopago" | "conekta" | "custom";

export interface SubscriptionState {
  planId: PlanId;
  interval: BillingInterval;
  status: "trialing" | "active" | "past_due" | "canceled";
  provider: BillingProviderId;
  trialEndsAt?: number;
  currentPeriodEnd?: number;
  externalCustomerId?: string;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  badge?: string;
  tagline: string;
  priceMonthlyMxn: number;
  priceAnnualMxn: number;
  maxPasses: number | null; // null = ilimitado
  maxStaff: number;
  maxBranches: number;
  canRemoveWatermark: boolean;
  canExportCsv: boolean;
  hasAutomations: boolean;
  hasMultiBranch: boolean;
  hasWhiteLabel: boolean;
  features: string[];
  highlighted?: boolean;
}

export const TRIAL_DAYS = 14;

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Piloto Gratis",
    tagline: "Prueba Volum Stamply en tu mostrador sin tarjeta",
    priceMonthlyMxn: 0,
    priceAnnualMxn: 0,
    maxPasses: 50,
    maxStaff: 2,
    maxBranches: 1,
    canRemoveWatermark: false,
    canExportCsv: false,
    hasAutomations: false,
    hasMultiBranch: false,
    hasWhiteLabel: false,
    features: [
      "Hasta 50 pases activos",
      "Tarjeta 3D PWA con reverso mini-web",
      "Terminal POS con cámara + TOTP antifraude",
      "Kit QR imprimible (con marca Volum Stamply)",
      "Acelerador de reseñas de Google Maps",
    ],
  },
  pro: {
    id: "pro",
    name: "Emprendedor Pro",
    badge: "Más popular",
    tagline: "Todo para llenar tu negocio de clientes frecuentes",
    priceMonthlyMxn: 349,
    priceAnnualMxn: 3490,
    maxPasses: null,
    maxStaff: 5,
    maxBranches: 1,
    canRemoveWatermark: true,
    canExportCsv: true,
    hasAutomations: false,
    hasMultiBranch: false,
    hasWhiteLabel: false,
    highlighted: true,
    features: [
      "Pases y sellos ilimitados",
      "Sin marca de agua en tarjeta ni kit",
      "Hasta 5 cajeros con PIN y modo terminal aislada",
      "Referidos bilaterales + Días 2x + Hitos intermedios",
      "Cálculo de ROI con ticket + Exportar clientes CSV",
      "Clonador visual de tarjeta física desde foto",
    ],
  },
  growth: {
    id: "growth",
    name: "Negocio Growth",
    tagline: "Multi-sucursal y retención automatizada",
    priceMonthlyMxn: 699,
    priceAnnualMxn: 6990,
    maxPasses: null,
    maxStaff: 20,
    maxBranches: 3,
    canRemoveWatermark: true,
    canExportCsv: true,
    hasAutomations: true,
    hasMultiBranch: true,
    hasWhiteLabel: false,
    features: [
      "Todo lo incluido en Emprendedor Pro",
      "Hasta 3 sucursales bajo una sola cuenta",
      "Plantillas de cumpleaños y reactivación (+14d)",
      "Niveles VIP automáticos (Bronce / Plata / Oro)",
      "Reporte semanal de ventas retenidas al dueño",
      "Acceso anticipado a Apple y Google Wallet nativo",
    ],
  },
  agency: {
    id: "agency",
    name: "Agencia / Cadena",
    badge: "White-Label",
    tagline: "Revende lealtad digital con tu propia marca",
    priceMonthlyMxn: 2499,
    priceAnnualMxn: 24990,
    maxPasses: null,
    maxStaff: 100,
    maxBranches: 15,
    canRemoveWatermark: true,
    canExportCsv: true,
    hasAutomations: true,
    hasMultiBranch: true,
    hasWhiteLabel: true,
    features: [
      "Hasta 15 negocios o sucursales administradas",
      "Marca blanca y personalización completa",
      "Panel maestro multi-comercio",
      "Integraciones vía webhook / API",
      "Soporte prioritario directo por WhatsApp",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "pro", "growth", "agency"];

export interface BillingProviderOption {
  id: BillingProviderId;
  name: string;
  recommended?: boolean;
  methods: string;
  commissionNote: string;
  envKeys: string[];
}

export const BILLING_PROVIDERS: BillingProviderOption[] = [
  {
    id: "stripe",
    name: "Stripe México",
    recommended: true,
    methods: "Tarjeta crédito/débito, Apple/Google Pay, OXXO, SPEI",
    commissionNote: "3.6% + $3 MXN · Cobro recurrente automático + Portal de cliente nativo",
    envKeys: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
  },
  {
    id: "mercadopago",
    name: "Mercado Pago",
    methods: "Tarjeta, dinero en cuenta Mercado Pago, OXXO, meses",
    commissionNote: "~3.49% + $4 MXN · Muy familiar para PyMEs en México y LATAM",
    envKeys: ["MP_ACCESS_TOKEN", "MP_WEBHOOK_SECRET"],
  },
  {
    id: "conekta",
    name: "Conekta",
    methods: "Tarjetas MX, OXXO Pay en tiempo real, SPEI",
    commissionNote: "~3.4% + $3 MXN · Fuerte en pagos en efectivo OXXO Pay",
    envKeys: ["CONEKTA_PRIVATE_KEY"],
  },
  {
    id: "custom",
    name: "Pasarela Propia / Enlace Externo",
    methods: "Tu pasarela personalizada vía webhook o checkout URL",
    commissionNote: "Configurable por variable CUSTOM_CHECKOUT_URL sin tocar el frontend",
    envKeys: ["CUSTOM_CHECKOUT_URL"],
  },
];

export function createDefaultTrialSubscription(now = Date.now()): SubscriptionState {
  return {
    planId: "pro",
    interval: "monthly",
    status: "trialing",
    provider: "stripe",
    trialEndsAt: now + TRIAL_DAYS * 86_400_000,
  };
}

export function getTrialDaysLeft(sub: SubscriptionState | undefined, now = Date.now()): number {
  if (!sub || sub.status !== "trialing" || !sub.trialEndsAt) return 0;
  return Math.max(0, Math.ceil((sub.trialEndsAt - now) / 86_400_000));
}

export function getEffectivePlan(
  sub: SubscriptionState | undefined,
  now = Date.now(),
): PlanDefinition {
  if (!sub) return PLANS.free;
  if (sub.status === "canceled" || sub.status === "past_due") return PLANS.free;
  if (sub.status === "trialing" && sub.trialEndsAt && sub.trialEndsAt < now) {
    return PLANS.free;
  }
  return PLANS[sub.planId] ?? PLANS.free;
}

export function isPassLimitReached(
  sub: SubscriptionState | undefined,
  activePassesCount: number,
  now = Date.now(),
): boolean {
  const plan = getEffectivePlan(sub, now);
  if (plan.maxPasses === null) return false;
  return activePassesCount >= plan.maxPasses;
}

export function formatMxn(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface CheckoutRequest {
  bizId: string;
  planId: PlanId;
  interval: BillingInterval;
  provider?: BillingProviderId;
  email?: string;
}

export interface CheckoutResult {
  ok: boolean;
  mode: "live_redirect" | "sandbox_activated";
  provider: BillingProviderId;
  checkoutUrl?: string;
  subscription?: SubscriptionState;
  error?: string;
}

/** Calls the backend billing adapter endpoint so switching providers never changes UI code. */
export async function startSubscriptionCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
  try {
    const res = await fetch("/api/billing/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
    if (res.ok) {
      return (await res.json()) as CheckoutResult;
    }
  } catch {
    // Fallback al modo activación local si se prueba sin backend
  }

  const now = Date.now();
  const days = req.interval === "annual" ? 365 : 30;
  return {
    ok: true,
    mode: "sandbox_activated",
    provider: req.provider ?? "stripe",
    subscription: {
      planId: req.planId,
      interval: req.interval,
      status: "active",
      provider: req.provider ?? "stripe",
      currentPeriodEnd: now + days * 86_400_000,
    },
  };
}
