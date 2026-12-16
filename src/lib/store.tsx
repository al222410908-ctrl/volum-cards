import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import {
  BIZ_ORDER,
  BUSINESSES,
  getBusinessPreset,
  type BizId,
  type BusinessPreset,
  type MenuHighlight,
  type StampGoal,
  type StampIconKey,
} from "./businesses";
import {
  addStamp,
  clampToGoal,
  createWelcomeBalance,
  isDoubleStampDay,
  redeem,
  type Balance,
  type RedeemResult,
  type StampResult,
} from "./loyalty";
import { supabase } from "./supabase";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  tier: "Gold VIP" | "Silver" | "Bronze";
}

export const CUSTOMERS: Customer[] = [
  { id: "c-001", name: "Carlos Mendoza", phone: "+52 81 1234 5678", tier: "Gold VIP" },
  { id: "c-002", name: "Valeria Ríos", phone: "+52 55 2841 0932", tier: "Silver" },
  { id: "c-003", name: "Diego Fernández", phone: "+52 33 1940 2271", tier: "Gold VIP" },
  { id: "c-004", name: "Ximena Torres", phone: "+52 81 3302 7745", tier: "Bronze" },
  { id: "c-005", name: "Andrés Salgado", phone: "+52 55 6623 1180", tier: "Silver" },
  { id: "c-006", name: "Renata Cruz", phone: "+52 442 118 4409", tier: "Bronze" },
  { id: "c-007", name: "Mateo Villaseñor", phone: "+52 33 8812 5530", tier: "Silver" },
  { id: "c-008", name: "Sofía Garza", phone: "+52 81 7719 0024", tier: "Gold VIP" },
  { id: "c-009", name: "Emiliano Ortiz", phone: "+52 222 403 9981", tier: "Bronze" },
  { id: "c-010", name: "Camila Treviño", phone: "+52 81 5560 3317", tier: "Silver" },
  { id: "c-011", name: "Iker Domínguez", phone: "+52 999 210 4476", tier: "Bronze" },
  { id: "c-012", name: "Regina Montes", phone: "+52 55 9034 6612", tier: "Silver" },
];

export const FALLBACK_MERCHANTS: MerchantUser[] = [
  {
    id: "m-001",
    email: "juan@cafetueste.com",
    name: "Juanito Pérez",
    role: "owner",
    bizId: "coffee",
    venueName: "Tueste Norte",
  },
  {
    id: "m-002",
    email: "clara@huellavet.com",
    name: "Clarita Gómez",
    role: "owner",
    bizId: "vet",
    venueName: "Huella Clínica",
  },
  {
    id: "m-003",
    email: "carlos@navajaco.com",
    name: "Carlos Mendoza",
    role: "owner",
    bizId: "barber",
    venueName: "Navaja & Co.",
  },
  {
    id: "m-004",
    email: "rodrigo@forjastudio.com",
    name: "Rodrigo Alba",
    role: "owner",
    bizId: "gym",
    venueName: "Forja Studio",
  },
  {
    id: "m-005",
    email: "elena@brumaspa.com",
    name: "Elena Ramos",
    role: "owner",
    bizId: "spa",
    venueName: "Bruma Spa",
  },
  {
    id: "m-006",
    email: "valentina@atelierlumen.com",
    name: "Valentina Solís",
    role: "owner",
    bizId: "boutique",
    venueName: "Atelier Lumen",
  },
];

export const HERO_CUSTOMER_ID = "c-001";

export interface MerchantUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "manager" | "cashier";
  bizId: BizId;
  venueName: string;
}

export interface StaffMember {
  id: string;
  name: string;
  pin: string; // 4 dígitos
  role: "cashier" | "manager";
  active: boolean;
  createdAt: number;
}

export interface AttributionStats {
  nfc: number;
  qr: number;
  whatsapp: number;
  direct: number;
}

export interface BusinessAnalytics {
  attribution: AttributionStats;
  reviewClicks: number;
}

export type AttributionChannel = keyof AttributionStats;

export interface Rules {
  venue: string;
  goal: StampGoal;
  unit: string;
  unitPlural: string;
  reward: string;
  placeId: string;
  requirePinForPos?: boolean;
  staff?: StaffMember[];
  whatsappTemplate?: string;
  // Mecánicas de retención
  welcomeStamps?: number;
  milestoneAt?: number;
  milestoneReward?: string;
  doubleStampDays?: number[];
  // Personalización visual & Reverso 3D (Mini-web)
  stampIconKey?: StampIconKey;
  about?: string;
  city?: string;
  promoText?: string;
  hours?: string;
  businessWhatsapp?: string;
  menuHighlights?: MenuHighlight[];
  showWatermark?: boolean;
  // Identidad visual propia / Réplica de tarjeta
  customLogoUrl?: string;
  customColor?: string;
  customAccentColor?: string;
  customCardBgUrl?: string;
  customCardTone?: "auto" | "light" | "dark";
  customStyleLabel?: string;
  // Analítica real del negocio
  analytics?: BusinessAnalytics;
}

export const EMPTY_ANALYTICS: BusinessAnalytics = {
  attribution: { nfc: 0, qr: 0, whatsapp: 0, direct: 0 },
  reviewClicks: 0,
};

export interface TxCounts {
  stamps: number;
  redeems: number;
}

export type TxnSource = "pos" | "card" | "admin";
export interface Txn {
  id: string;
  customerId: string;
  kind: "stamp" | "redeem";
  at: number;
  source: TxnSource;
  stampedBy?: string;
}

interface State {
  bizId: BizId;
  rules: Record<BizId, Rules>;
  balances: Record<BizId, Record<string, Balance>>;
  txns: Record<BizId, Txn[]>;
  txCounts: Record<BizId, TxCounts>;
}

export const EMPTY_BALANCE: Balance = { stamps: 0, redeemed: 0, lastVisit: 0, lastStampAt: 0 };

const STORAGE_KEY = "stamply:v3";
const AUTH_USER_KEY = "stamply:auth_user";
const LEGACY_AUTH_USER_KEY = "volumcards:auth_user";
const STAFF_KEY_PREFIX = "stamply:staff:";
const BROADCAST_CHANNEL = "stamply_channel";

function loadLocalStaff(bizId: string): StaffMember[] | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = localStorage.getItem(`${STAFF_KEY_PREFIX}${bizId}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StaffMember[]) : undefined;
  } catch {
    return undefined;
  }
}

function saveLocalStaff(bizId: string, staff: StaffMember[] | undefined) {
  if (typeof window === "undefined" || !staff) return;
  try {
    localStorage.setItem(`${STAFF_KEY_PREFIX}${bizId}`, JSON.stringify(staff));
  } catch {}
}

function packPublicRules(rules: Rules): string {
  // Nunca serializar PINs de cajeros (`staff`) en el campo público `logo_url`
  const { customLogoUrl, staff: _privateStaff, ...publicExtra } = rules;
  return JSON.stringify({ v: 1, logo: customLogoUrl, extra: publicExtra });
}

function presetRules(p: BusinessPreset): Rules {
  return {
    venue: p.venue,
    goal: p.goal,
    unit: p.unit,
    unitPlural: p.unitPlural,
    reward: p.reward,
    placeId: p.placeId,
    welcomeStamps: 1,
    milestoneAt: p.goal >= 8 ? 4 : p.goal >= 6 ? 3 : 0,
    milestoneReward: p.goal >= 6 ? "Beneficio sorpresa a mitad de tarjeta" : "",
    doubleStampDays: [2], // Martes de doble sello por defecto
    stampIconKey: "auto",
    about: p.about ?? "",
    city: p.city ?? "",
    promoText: p.promoText ?? "",
    hours: p.hours ?? "Lun–Sáb 9:00 – 20:00",
    menuHighlights: p.menuHighlights ?? [],
    showWatermark: true,
  };
}

function seed(_now: number): State {
  const rules = {} as State["rules"];
  const balances = {} as State["balances"];
  const txns = {} as State["txns"];
  const txCounts = {} as State["txCounts"];
  BIZ_ORDER.forEach((id) => {
    rules[id] = presetRules(BUSINESSES[id]);
    balances[id] = {};
    txns[id] = [];
    txCounts[id] = { stamps: 0, redeems: 0 };
  });
  return { bizId: "coffee", rules, balances, txns, txCounts };
}

interface Ctx {
  ready: boolean;
  user: MerchantUser | null;
  bizId: BizId;
  preset: BusinessPreset;
  rules: Rules;
  balances: Record<string, Balance>;
  balanceOf: (customerId: string) => Balance;
  txns: Txn[];
  txCounts: TxCounts;
  analytics: BusinessAnalytics;
  setBiz: (id: BizId) => void;
  login: (
    email: string,
    password?: string,
  ) => Promise<{ ok: boolean; needsVerification?: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  resendVerification: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  registerMerchant: (input: {
    email: string;
    password?: string;
    name: string;
    venue: string;
    category: string;
    city: string;
    unit: string;
    unitPlural: string;
    reward: string;
    goal: StampGoal;
    placeId?: string;
  }) => Promise<{ ok: boolean; needsVerification?: boolean; error?: string }>;
  stamp: (
    customerId: string,
    source: TxnSource,
    opts?: { enforceCooldown?: boolean; stampedBy?: string; count?: number; autoDouble?: boolean },
  ) => StampResult;
  grantWelcomeStamps: (customerId: string, bizIdOverride?: BizId) => Balance;
  redeemReward: (
    customerId: string,
    source: TxnSource,
    opts?: { stampedBy?: string },
  ) => RedeemResult;
  updateRules: (patch: Partial<Rules>) => void;
  trackAttribution: (channel: AttributionChannel, bizIdOverride?: BizId) => void;
  trackReviewClick: (bizIdOverride?: BizId) => void;
  resetDemo: () => void;
}

const VolumContext = createContext<Ctx | null>(null);

export function VolumProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => seed(0));
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<MerchantUser | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(AUTH_USER_KEY) ?? localStorage.getItem(LEGACY_AUTH_USER_KEY);
      return raw ? (JSON.parse(raw) as MerchantUser) : null;
    } catch {
      return null;
    }
  });
  const stateRef = useRef(state);
  stateRef.current = state;

  // 1. Inicialización local rápida y sincronización de sesión Supabase Auth
  useEffect(() => {
    let next = seed(Date.now());
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("stamply:v2");
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<State>;
        next = {
          ...next,
          ...parsed,
          txCounts: { ...next.txCounts, ...(parsed.txCounts || {}) },
        };
      }
    } catch {
      /* ignore corrupted storage */
    }

    try {
      const authRaw =
        localStorage.getItem(AUTH_USER_KEY) ?? localStorage.getItem(LEGACY_AUTH_USER_KEY);
      if (authRaw) {
        const savedUser = JSON.parse(authRaw) as MerchantUser;
        if (savedUser?.bizId) {
          next.bizId = savedUser.bizId;
          setUser(savedUser);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(savedUser));
        }
      }
    } catch {
      /* ignore */
    }

    setState(next);
    setReady(true);

    // Verificar sesión activa real en Supabase Auth
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!data.session && typeof window !== "undefined") {
          // Mantener sesión solo si Supabase confirma un usuario válido
          return;
        }
        const u = data.session?.user;
        if (u) {
          const meta = (u.user_metadata || {}) as Record<string, any>;
          const venueName = (meta.venueName as string) || "Mi Negocio";
          const bizSlug =
            (meta.bizId as BizId) ||
            ((venueName
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, "") || `biz-${u.id.slice(0, 6)}`) as BizId);
          const merchant: MerchantUser = {
            id: u.id,
            email: u.email || "",
            name:
              (meta.name as string) ||
              (meta.full_name as string) ||
              u.email?.split("@")[0] ||
              "Propietario",
            role: "owner",
            bizId: bizSlug,
            venueName,
          };
          setUser(merchant);
          setState((s) => ({ ...s, bizId: bizSlug }));
          try {
            localStorage.setItem(AUTH_USER_KEY, JSON.stringify(merchant));
          } catch {}
        }
      })
      .catch(() => {});

    // Sincronizar sesión real de Supabase Auth (Google OAuth o correo verificado)
    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
        try {
          localStorage.removeItem(AUTH_USER_KEY);
          localStorage.removeItem(LEGACY_AUTH_USER_KEY);
        } catch {}
        return;
      }
      if (session?.user) {
        const u = session.user;
        const meta = (u.user_metadata || {}) as Record<string, any>;
        const venueName = (meta.venueName as string) || "Mi Negocio";
        const bizSlug =
          (meta.bizId as BizId) ||
          ((venueName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") || `biz-${u.id.slice(0, 6)}`) as BizId);
        const merchant: MerchantUser = {
          id: u.id,
          email: u.email || "",
          name:
            (meta.name as string) ||
            (meta.full_name as string) ||
            u.email?.split("@")[0] ||
            "Propietario",
          role: "owner",
          bizId: bizSlug,
          venueName,
        };
        setUser(merchant);
        setState((s) => ({ ...s, bizId: bizSlug }));
        try {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(merchant));
        } catch {}
      }
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, []);

  // 2. Sincronización en Tiempo Real con Supabase (Carga inicial y WebSockets multi-dispositivo)
  useEffect(() => {
    if (typeof window === "undefined") return;

    // A0. Cargar configuración/reglas e identidad 3D del negocio desde Supabase
    supabase
      .from("businesses")
      .select("*")
      .eq("id", state.bizId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data) {
          let extra: Partial<Rules> = {};
          let customLogoUrl: string | undefined;
          if (typeof data.logo_url === "string" && data.logo_url.startsWith('{"v":1,')) {
            try {
              const parsed = JSON.parse(data.logo_url) as { logo?: string; extra?: Partial<Rules> };
              customLogoUrl = parsed.logo;
              extra = parsed.extra ?? {};
            } catch {}
          } else if (typeof data.logo_url === "string" && data.logo_url) {
            customLogoUrl = data.logo_url;
          }

          const localStaff = loadLocalStaff(state.bizId);
          // Limpiar staff legado si aún venía en `extra` y moverlo al almacenamiento local privado
          const legacyStaff = Array.isArray(extra.staff) ? extra.staff : undefined;
          if (legacyStaff && !localStaff) {
            saveLocalStaff(state.bizId, legacyStaff);
          }
          const { staff: _ignoredStaff, ...publicExtra } = extra;

          setState((s) => ({
            ...s,
            rules: {
              ...s.rules,
              [state.bizId]: {
                ...(s.rules[state.bizId] ?? {
                  venue: data.venue || "Mi Negocio",
                  goal: 8,
                  unit: "Consumo",
                  unitPlural: "Consumos",
                  reward: "Premio de Fidelidad",
                  placeId: "",
                }),
                ...publicExtra,
                staff: localStaff ?? s.rules[state.bizId]?.staff ?? legacyStaff,
                venue: data.venue || s.rules[state.bizId]?.venue || "Mi Negocio",
                goal: ([5, 6, 8, 10].includes(Number(data.goal))
                  ? Number(data.goal)
                  : 8) as StampGoal,
                unit: data.unit || s.rules[state.bizId]?.unit || "Consumo",
                unitPlural: data.unit_plural || s.rules[state.bizId]?.unitPlural || "Consumos",
                reward: data.reward || s.rules[state.bizId]?.reward || "Premio de Fidelidad",
                placeId: data.place_id ?? s.rules[state.bizId]?.placeId ?? "",
                ...(customLogoUrl ? { customLogoUrl } : {}),
              },
            },
          }));
        }
      })
      .catch(() => {});

    // A. Cargar balances existentes desde Supabase
    supabase
      .from("balances")
      .select("*")
      .eq("biz_id", state.bizId)
      .then(({ data, error }) => {
        if (!error && data && data.length > 0) {
          const loaded: Record<string, Balance> = {};
          data.forEach((row: any) => {
            loaded[row.customer_id] = {
              stamps: Number(row.stamps) || 0,
              redeemed: Number(row.redeemed) || 0,
              lastVisit: Number(row.last_visit) || Date.now(),
              lastStampAt: Number(row.last_stamp_at) || 0,
            };
          });
          setState((s) => ({
            ...s,
            balances: {
              ...s.balances,
              [state.bizId]: {
                ...s.balances[state.bizId],
                ...loaded,
              },
            },
          }));
        }
      })
      .catch(() => {});

    // B. Cargar transacciones recientes (hasta 200) y conteos exactos desde Supabase
    supabase
      .from("transactions")
      .select("*")
      .eq("biz_id", state.bizId)
      .order("at", { ascending: false })
      .limit(200)
      .then(({ data, error }) => {
        if (!error && data) {
          const loadedTxns: Txn[] = data.map((row: any) => ({
            id: row.id,
            customerId: row.customer_id,
            kind: row.kind,
            at: Number(row.at) || Date.now(),
            source: row.source || "pos",
            stampedBy: row.cashier || undefined,
          }));
          setState((s) => ({
            ...s,
            txns: {
              ...s.txns,
              [state.bizId]: loadedTxns,
            },
          }));
        }
      })
      .catch(() => {});

    Promise.all([
      supabase
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("biz_id", state.bizId)
        .eq("kind", "stamp"),
      supabase
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("biz_id", state.bizId)
        .eq("kind", "redeem"),
    ])
      .then(([stampsRes, redeemsRes]) => {
        if (!stampsRes.error && !redeemsRes.error) {
          setState((s) => ({
            ...s,
            txCounts: {
              ...s.txCounts,
              [state.bizId]: {
                stamps: stampsRes.count ?? 0,
                redeems: redeemsRes.count ?? 0,
              },
            },
          }));
        }
      })
      .catch(() => {});

    // C. Suscripción Realtime por WebSockets (única fuente de verdad multi-dispositivo)
    const channel = supabase
      .channel(`rt_stamply_${state.bizId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "balances",
          filter: `biz_id=eq.${state.bizId}`,
        },
        (payload: any) => {
          const row = payload.new;
          if (!row || !row.customer_id) return;
          setState((s) => ({
            ...s,
            balances: {
              ...s.balances,
              [state.bizId]: {
                ...s.balances[state.bizId],
                [row.customer_id]: {
                  stamps: Number(row.stamps) || 0,
                  redeemed: Number(row.redeemed) || 0,
                  lastVisit: Number(row.last_visit) || Date.now(),
                  lastStampAt: Number(row.last_stamp_at) || 0,
                },
              },
            },
          }));
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "transactions",
          filter: `biz_id=eq.${state.bizId}`,
        },
        (payload: any) => {
          const row = payload.new;
          if (!row) return;
          const newTxn: Txn = {
            id: row.id,
            customerId: row.customer_id,
            kind: row.kind,
            at: Number(row.at) || Date.now(),
            source: row.source || "pos",
            stampedBy: row.cashier || undefined,
          };
          setState((s) => {
            const existing = s.txns[state.bizId] || [];
            const alreadyPresent = existing.some((t) => t.id === newTxn.id);
            const prevCounts = s.txCounts[state.bizId] ?? { stamps: 0, redeems: 0 };
            return {
              ...s,
              txns: {
                ...s.txns,
                [state.bizId]: [newTxn, ...existing.filter((t) => t.id !== newTxn.id)].slice(
                  0,
                  200,
                ),
              },
              txCounts: alreadyPresent
                ? s.txCounts
                : {
                    ...s.txCounts,
                    [state.bizId]: {
                      stamps: prevCounts.stamps + (newTxn.kind === "stamp" ? 1 : 0),
                      redeems: prevCounts.redeems + (newTxn.kind === "redeem" ? 1 : 0),
                    },
                  },
            };
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [state.bizId]);

  // 3. Sincronización instantánea entre pestañas del mismo navegador (BroadcastChannel)
  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;
    const channel = new BroadcastChannel(BROADCAST_CHANNEL);

    channel.onmessage = (event) => {
      const data = event.data;
      if (!data) return;

      if (data.type === "stamp" || data.type === "redeem") {
        setState((s) => {
          if (s.bizId !== data.bizId) return s;
          return {
            ...s,
            balances: {
              ...s.balances,
              [data.bizId]: {
                ...s.balances[data.bizId],
                [data.customerId]: data.balance,
              },
            },
            txns: data.txn
              ? {
                  ...s.txns,
                  [data.bizId]: [
                    data.txn,
                    ...(s.txns[data.bizId] || []).filter((t) => t.id !== data.txn.id),
                  ].slice(0, 200),
                }
              : s.txns,
          };
        });
      } else if (data.type === "rules_updated") {
        setState((s) => ({
          ...s,
          rules: { ...s.rules, [data.bizId]: data.rules },
        }));
      }
    };

    return () => {
      channel.close();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state, ready]);

  useEffect(() => {
    document.documentElement.dataset["biz"] = state.bizId;
  }, [state.bizId]);

  const setBiz = useCallback((id: BizId) => setState((s) => ({ ...s, bizId: id })), []);

  const pushTxn = (s: State, t: Omit<Txn, "id" | "at">, at: number): Txn[] =>
    [
      { ...t, id: `${at}-${Math.random().toString(36).slice(2, 7)}`, at },
      ...(s.txns[s.bizId] || []),
    ].slice(0, 200);

  const stamp = useCallback<Ctx["stamp"]>((customerId, source, opts) => {
    const s = stateRef.current;
    const now = Date.now();
    const b = s.balances[s.bizId]?.[customerId] ?? EMPTY_BALANCE;
    const activeRules = s.rules[s.bizId];
    const goal = activeRules?.goal ?? 8;
    const doubleToday =
      opts?.autoDouble !== false && isDoubleStampDay(activeRules?.doubleStampDays, now);
    const count = opts?.count ?? (doubleToday ? 2 : 1);
    const res = addStamp(b, goal, now, {
      enforceCooldown: opts?.enforceCooldown,
      count,
      milestoneAt: activeRules?.milestoneAt,
    });
    if (res.ok) {
      const cashierName = opts?.stampedBy || "Caja Principal";
      const prevCounts = s.txCounts[s.bizId] ?? { stamps: 0, redeems: 0 };
      const next: State = {
        ...s,
        balances: {
          ...s.balances,
          [s.bizId]: { ...(s.balances[s.bizId] || {}), [customerId]: res.balance },
        },
        txns: {
          ...s.txns,
          [s.bizId]: pushTxn(s, { customerId, kind: "stamp", source, stampedBy: cashierName }, now),
        },
        txCounts: {
          ...s.txCounts,
          [s.bizId]: { ...prevCounts, stamps: prevCounts.stamps + 1 },
        },
      };
      stateRef.current = next;
      setState(next);

      // Broadcast a otras pestañas del mismo navegador
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        try {
          const channel = new BroadcastChannel(BROADCAST_CHANNEL);
          channel.postMessage({
            type: "stamp",
            bizId: s.bizId,
            customerId,
            balance: res.balance,
            txn: next.txns[s.bizId]?.[0],
          });
          channel.close();
        } catch {}
      }

      // Persistir en Supabase (única fuente de verdad multi-dispositivo)
      if (typeof window !== "undefined") {
        try {
          supabase
            .from("balances")
            .upsert({
              id: `${s.bizId}:${customerId}`,
              biz_id: s.bizId,
              customer_id: customerId,
              stamps: res.balance.stamps,
              redeemed: res.balance.redeemed,
              last_visit: res.balance.lastVisit,
              last_stamp_at: res.balance.lastStampAt,
            })
            .then(() => {});

          const txnItem = next.txns[s.bizId]?.[0];
          if (txnItem) {
            supabase
              .from("transactions")
              .upsert({
                id: txnItem.id,
                biz_id: s.bizId,
                customer_id: customerId,
                kind: "stamp",
                source,
                cashier: cashierName,
                at: txnItem.at,
              })
              .then(() => {});
          }
        } catch {}
      }
    }
    return res;
  }, []);

  const grantWelcomeStamps = useCallback<Ctx["grantWelcomeStamps"]>((customerId, bizIdOverride) => {
    const s = stateRef.current;
    const targetBiz = bizIdOverride ?? s.bizId;
    const existing = s.balances[targetBiz]?.[customerId];
    if (existing && (existing.stamps > 0 || existing.redeemed > 0)) {
      return existing;
    }
    const now = Date.now();
    const activeRules = s.rules[targetBiz];
    const goal = activeRules?.goal ?? 8;
    const welcomeCount = activeRules?.welcomeStamps ?? 1;
    const initial = createWelcomeBalance(welcomeCount, goal, now);

    const next: State = {
      ...s,
      balances: {
        ...s.balances,
        [targetBiz]: { ...(s.balances[targetBiz] || {}), [customerId]: initial },
      },
    };
    stateRef.current = next;
    setState(next);

    if (typeof window !== "undefined" && initial.stamps > 0) {
      try {
        supabase
          .from("balances")
          .upsert({
            id: `${targetBiz}:${customerId}`,
            biz_id: targetBiz,
            customer_id: customerId,
            stamps: initial.stamps,
            redeemed: 0,
            last_visit: initial.lastVisit,
            last_stamp_at: 0,
          })
          .then(() => {});
      } catch {}
    }
    return initial;
  }, []);

  const redeemReward = useCallback<Ctx["redeemReward"]>((customerId, source, opts) => {
    const s = stateRef.current;
    const now = Date.now();
    const b = s.balances[s.bizId]?.[customerId] ?? EMPTY_BALANCE;
    const goal = s.rules[s.bizId]?.goal ?? 8;
    const res = redeem(b, goal, now);
    if (res.ok) {
      const cashierName = opts?.stampedBy || "Caja Principal";
      const prevCounts = s.txCounts[s.bizId] ?? { stamps: 0, redeems: 0 };
      const next: State = {
        ...s,
        balances: {
          ...s.balances,
          [s.bizId]: { ...(s.balances[s.bizId] || {}), [customerId]: res.balance },
        },
        txns: {
          ...s.txns,
          [s.bizId]: pushTxn(
            s,
            { customerId, kind: "redeem", source, stampedBy: cashierName },
            now,
          ),
        },
        txCounts: {
          ...s.txCounts,
          [s.bizId]: { ...prevCounts, redeems: prevCounts.redeems + 1 },
        },
      };
      stateRef.current = next;
      setState(next);

      // Broadcast a otras pestañas
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        try {
          const channel = new BroadcastChannel(BROADCAST_CHANNEL);
          channel.postMessage({
            type: "redeem",
            bizId: s.bizId,
            customerId,
            balance: res.balance,
            txn: next.txns[s.bizId]?.[0],
          });
          channel.close();
        } catch {}
      }

      // Persistir en Supabase (única fuente de verdad)
      if (typeof window !== "undefined") {
        try {
          supabase
            .from("balances")
            .upsert({
              id: `${s.bizId}:${customerId}`,
              biz_id: s.bizId,
              customer_id: customerId,
              stamps: res.balance.stamps,
              redeemed: res.balance.redeemed,
              last_visit: res.balance.lastVisit,
              last_stamp_at: res.balance.lastStampAt,
            })
            .then(() => {});

          const txnItem = next.txns[s.bizId]?.[0];
          if (txnItem) {
            supabase
              .from("transactions")
              .upsert({
                id: txnItem.id,
                biz_id: s.bizId,
                customer_id: customerId,
                kind: "redeem",
                source,
                cashier: cashierName,
                at: txnItem.at,
              })
              .then(() => {});
          }
        } catch {}
      }
    }
    return res;
  }, []);

  const updateRules = useCallback((patch: Partial<Rules>) => {
    setState((s) => {
      const current = s.rules[s.bizId] ?? {
        venue: "Mi Negocio",
        goal: 8,
        unit: "Consumo",
        unitPlural: "Consumos",
        reward: "Premio de Fidelidad",
        placeId: `ChIJ-${s.bizId}`,
      };
      const rules = { ...current, ...patch };
      const currentBizBalances = s.balances[s.bizId] || {};
      const clamped = Object.fromEntries(
        Object.entries(currentBizBalances).map(([cid, b]) => [
          cid,
          { ...b, stamps: clampToGoal(b.stamps, rules.goal) },
        ]),
      );

      // Guardar PINs de cajeros únicamente en almacenamiento privado del propietario (nunca en logo_url público)
      if (patch.staff !== undefined) {
        saveLocalStaff(s.bizId, rules.staff);
      }

      // Persistir reglas públicas en Supabase
      if (typeof window !== "undefined") {
        try {
          supabase
            .from("businesses")
            .upsert({
              id: s.bizId,
              venue: rules.venue,
              goal: rules.goal,
              unit: rules.unit,
              unit_plural: rules.unitPlural,
              reward: rules.reward,
              place_id: rules.placeId || null,
              logo_url: packPublicRules(rules),
            })
            .then(() => {});
        } catch {}

        if ("BroadcastChannel" in window) {
          try {
            const channel = new BroadcastChannel(BROADCAST_CHANNEL);
            channel.postMessage({ type: "rules_updated", bizId: s.bizId, rules });
            channel.close();
          } catch {}
        }
      }

      return {
        ...s,
        rules: { ...s.rules, [s.bizId]: rules },
        balances: { ...s.balances, [s.bizId]: clamped },
      };
    });
  }, []);

  const trackAttribution = useCallback((channel: AttributionChannel, bizIdOverride?: BizId) => {
    setState((s) => {
      const targetBiz = bizIdOverride ?? s.bizId;
      const current = s.rules[targetBiz];
      if (!current) return s;
      const prev = current.analytics ?? EMPTY_ANALYTICS;
      const nextAnalytics: BusinessAnalytics = {
        ...prev,
        attribution: {
          ...prev.attribution,
          [channel]: (prev.attribution[channel] || 0) + 1,
        },
      };
      const updatedRules: Rules = { ...current, analytics: nextAnalytics };
      if (typeof window !== "undefined") {
        try {
          supabase
            .from("businesses")
            .upsert({
              id: targetBiz,
              venue: updatedRules.venue,
              goal: updatedRules.goal,
              unit: updatedRules.unit,
              unit_plural: updatedRules.unitPlural,
              reward: updatedRules.reward,
              place_id: updatedRules.placeId || null,
              logo_url: packPublicRules(updatedRules),
            })
            .then(() => {});
        } catch {}
      }
      return {
        ...s,
        rules: { ...s.rules, [targetBiz]: updatedRules },
      };
    });
  }, []);

  const trackReviewClick = useCallback((bizIdOverride?: BizId) => {
    setState((s) => {
      const targetBiz = bizIdOverride ?? s.bizId;
      const current = s.rules[targetBiz];
      if (!current) return s;
      const prev = current.analytics ?? EMPTY_ANALYTICS;
      const nextAnalytics: BusinessAnalytics = {
        ...prev,
        reviewClicks: (prev.reviewClicks || 0) + 1,
      };
      const updatedRules: Rules = { ...current, analytics: nextAnalytics };
      if (typeof window !== "undefined") {
        try {
          supabase
            .from("businesses")
            .upsert({
              id: targetBiz,
              venue: updatedRules.venue,
              goal: updatedRules.goal,
              unit: updatedRules.unit,
              unit_plural: updatedRules.unitPlural,
              reward: updatedRules.reward,
              place_id: updatedRules.placeId || null,
              logo_url: packPublicRules(updatedRules),
            })
            .then(() => {});
        } catch {}
      }
      return {
        ...s,
        rules: { ...s.rules, [targetBiz]: updatedRules },
      };
    });
  }, []);

  const resetDemo = useCallback(() => {
    setState((s) => ({ ...seed(Date.now()), bizId: s.bizId }));
  }, []);

  const login = useCallback(async (email: string, password?: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password?.trim()) {
      return { ok: false, error: "Ingresa tu correo electrónico y contraseña." };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: password.trim(),
      });
      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("email not confirmed")) {
          return {
            ok: false,
            needsVerification: true,
            error:
              "Tu correo aún no ha sido verificado. Revisa tu bandeja de entrada o reenvía el enlace.",
          };
        }
        return { ok: false, error: "Correo o contraseña incorrectos." };
      }

      if (data.user) {
        const meta = (data.user.user_metadata || {}) as Record<string, any>;
        const venueName = (meta.venueName as string) || "Mi Negocio";
        const bizSlug =
          (meta.bizId as BizId) ||
          ((venueName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") || `biz-${data.user.id.slice(0, 6)}`) as BizId);
        const merchant: MerchantUser = {
          id: data.user.id,
          email: data.user.email || cleanEmail,
          name: (meta.name as string) || (meta.full_name as string) || "Propietario",
          role: "owner",
          bizId: bizSlug,
          venueName,
        };
        setUser(merchant);
        setState((s) => ({ ...s, bizId: bizSlug }));
        if (typeof window !== "undefined") {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(merchant));
        }
        return { ok: true };
      }
    } catch {
      return {
        ok: false,
        error: "No pudimos conectar con el servidor de autenticación. Intenta de nuevo.",
      };
    }

    return { ok: false, error: "Correo o contraseña incorrectos." };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch {
      return { ok: false, error: "No se pudo iniciar sesión con Google." };
    }
  }, []);

  const resendVerification = useCallback(async (email: string) => {
    try {
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: redirectTo },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch {
      return { ok: false, error: "No se pudo reenviar el correo de verificación." };
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try {
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo,
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch {
      return { ok: false, error: "No se pudo enviar el enlace de recuperación." };
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    supabase.auth.signOut().catch(() => {});
    if (typeof window !== "undefined") {
      localStorage.removeItem(AUTH_USER_KEY);
      localStorage.removeItem(LEGACY_AUTH_USER_KEY);
      sessionStorage.removeItem("stamply:pos_cashier");
    }
  }, []);

  const registerMerchant = useCallback(
    async (input: {
      email: string;
      password?: string;
      name: string;
      venue: string;
      category: string;
      city: string;
      unit: string;
      unitPlural: string;
      reward: string;
      goal: StampGoal;
      placeId?: string;
    }) => {
      const cleanEmail = input.email.trim().toLowerCase();
      if (!input.password || input.password.trim().length < 6) {
        return { ok: false, error: "La contraseña debe tener al menos 6 caracteres." };
      }

      const baseSlug =
        input.venue
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || `biz-${Date.now()}`;
      const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}` as BizId;
      let needsVerification = false;
      let userId = `m-${Date.now().toString(36)}`;

      try {
        const redirectTo =
          typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password: input.password.trim(),
          options: {
            emailRedirectTo: redirectTo,
            data: {
              name: input.name || "Propietario",
              bizId: slug,
              venueName: input.venue,
              role: "owner",
            },
          },
        });
        if (authErr) {
          const msg = authErr.message.toLowerCase();
          if (msg.includes("already registered") || msg.includes("already exists")) {
            return {
              ok: false,
              error: "Este correo ya está registrado. Inicia sesión o recupera tu contraseña.",
            };
          }
          return { ok: false, error: authErr.message || "No se pudo crear la cuenta." };
        }
        if (authData.user) {
          if (Array.isArray(authData.user.identities) && authData.user.identities.length === 0) {
            return {
              ok: false,
              error: "Este correo ya está registrado. Inicia sesión para continuar.",
            };
          }
          userId = authData.user.id;
          if (!authData.session) {
            needsVerification = true;
          }
        }
      } catch {
        return {
          ok: false,
          error: "No pudimos conectar con el servidor de registro. Intenta de nuevo.",
        };
      }

      const registeredMerchant: MerchantUser = {
        id: userId,
        email: cleanEmail,
        name: input.name || "Propietario",
        role: "owner",
        bizId: slug,
        venueName: input.venue,
      };

      const finalRules: Rules = {
        venue: input.venue,
        goal: input.goal,
        unit: input.unit,
        unitPlural: input.unitPlural,
        reward: input.reward,
        placeId: input.placeId || "",
        welcomeStamps: 1,
        city: input.city,
        about: `${input.venue} — ${input.category} en ${input.city}.`,
        showWatermark: true,
        analytics: EMPTY_ANALYTICS,
      };

      try {
        await supabase.from("businesses").upsert({
          id: slug,
          venue: finalRules.venue,
          category: input.category,
          goal: finalRules.goal,
          unit: finalRules.unit,
          unit_plural: finalRules.unitPlural,
          reward: finalRules.reward,
          place_id: finalRules.placeId || null,
          logo_url: packPublicRules(finalRules),
        });
      } catch {}

      setState((s) => ({
        ...s,
        bizId: slug,
        rules: { ...s.rules, [slug]: finalRules },
        balances: { ...s.balances, [slug]: {} },
        txns: { ...s.txns, [slug]: [] },
        txCounts: { ...s.txCounts, [slug]: { stamps: 0, redeems: 0 } },
      }));

      if (!needsVerification) {
        setUser(registeredMerchant);
        if (typeof window !== "undefined") {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(registeredMerchant));
        }
      }

      return { ok: true, needsVerification };
    },
    [],
  );

  const currentRules: Rules = state.rules[state.bizId] ?? {
    venue: user?.venueName || "Mi Negocio",
    goal: 8,
    unit: "Consumo",
    unitPlural: "Consumos",
    reward: "1 Premio de Fidelidad",
    placeId: "",
  };

  const currentBalances = state.balances[state.bizId] ?? {};
  const currentTxns = state.txns[state.bizId] ?? [];
  const currentTxCounts = state.txCounts[state.bizId] ?? {
    stamps: currentTxns.filter((t) => t.kind === "stamp").length,
    redeems: currentTxns.filter((t) => t.kind === "redeem").length,
  };
  const currentAnalytics = currentRules.analytics ?? EMPTY_ANALYTICS;
  const currentPreset = getBusinessPreset(state.bizId, currentRules, user?.venueName);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      user,
      bizId: state.bizId,
      preset: currentPreset,
      rules: currentRules,
      balances: currentBalances,
      balanceOf: (id: string) => currentBalances[id] ?? EMPTY_BALANCE,
      txns: currentTxns,
      txCounts: currentTxCounts,
      analytics: currentAnalytics,
      setBiz,
      login,
      loginWithGoogle,
      resendVerification,
      resetPassword,
      logout,
      registerMerchant,
      stamp,
      grantWelcomeStamps,
      redeemReward,
      updateRules,
      trackAttribution,
      trackReviewClick,
      resetDemo,
    }),
    [
      ready,
      user,
      state.bizId,
      currentPreset,
      currentRules,
      currentBalances,
      currentTxns,
      currentTxCounts,
      currentAnalytics,
      setBiz,
      login,
      loginWithGoogle,
      resendVerification,
      resetPassword,
      logout,
      registerMerchant,
      stamp,
      grantWelcomeStamps,
      redeemReward,
      updateRules,
      trackAttribution,
      trackReviewClick,
      resetDemo,
    ],
  );

  return <VolumContext.Provider value={value}>{children}</VolumContext.Provider>;
}

export function useVolum() {
  const ctx = useContext(VolumContext);
  if (!ctx) throw new Error("useVolum must be used inside VolumProvider");
  return ctx;
}

export const CUSTOM_CUSTOMERS_KEY = "stamply:custom_customers";
export const CUSTOMER_PROFILE_KEY = "stamply:customer_profile";
const LEGACY_CUSTOM_CUSTOMERS_KEY = "volumcards:custom_customers";
const LEGACY_CUSTOMER_PROFILE_KEY = "volumcards:customer_profile";

export function getAllCustomers(): Customer[] {
  let custom: Customer[] = [];
  if (typeof window !== "undefined") {
    try {
      const raw =
        localStorage.getItem(CUSTOM_CUSTOMERS_KEY) ??
        localStorage.getItem(LEGACY_CUSTOM_CUSTOMERS_KEY);
      if (raw) custom = JSON.parse(raw);
    } catch {}
  }
  return custom;
}

export function getStoredCustomerProfile(): Customer | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      localStorage.getItem(CUSTOMER_PROFILE_KEY) ??
      localStorage.getItem(LEGACY_CUSTOMER_PROFILE_KEY);
    return raw ? (JSON.parse(raw) as Customer) : null;
  } catch {
    return null;
  }
}

export async function saveCustomerProfile(customer: Customer, bizId?: string): Promise<Customer> {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(customer));
      const allCustom: Customer[] = JSON.parse(localStorage.getItem(CUSTOM_CUSTOMERS_KEY) || "[]");
      if (!allCustom.some((c) => c.id === customer.id)) {
        allCustom.push(customer);
        localStorage.setItem(CUSTOM_CUSTOMERS_KEY, JSON.stringify(allCustom));
      }
    } catch {}
  }

  // Guardar en Supabase para que la terminal de caja (POS) lo encuentre por nombre o teléfono
  try {
    supabase
      .from("customers")
      .upsert({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        tier: customer.tier,
      })
      .then(() => {});

    if (bizId) {
      supabase
        .from("balances")
        .upsert({
          id: `${bizId}:${customer.id}`,
          biz_id: bizId,
          customer_id: customer.id,
          stamps: 0,
          redeemed: 0,
          last_visit: Date.now(),
          last_stamp_at: 0,
        })
        .then(() => {});
    }
  } catch {}

  return customer;
}

export function customerById(id: string): Customer {
  const all = getAllCustomers();
  const found = all.find((c) => c.id === id);
  if (found) return found;

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY);
      if (raw) {
        const c = JSON.parse(raw) as Customer;
        if (c.id === id) return c;
      }
    } catch {}
  }

  return {
    id,
    name: "Cliente Frecuente",
    phone: "+52 55 0000 0000",
    tier: "Silver",
  };
}

export function ago(ts: number, now: number | null) {
  if (!now || !ts) return "—";
  const m = Math.max(0, Math.round((now - ts) / 60_000));
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

export function passSerial(bizId: BizId, customerId: string) {
  return `ST-${bizId.slice(0, 3).toUpperCase()}-${customerId.replace("c-", "")}7`;
}

export function getWhatsAppLoyaltyUrl(params: {
  phone: string;
  customerName: string;
  venue: string;
  stamps: number;
  goal: number;
  reward: string;
  unitPlural: string;
  cardUrl?: string;
}): string {
  const cleanPhone = params.phone.replace(/[^0-9]/g, "");
  const isTargetComplete = params.stamps >= params.goal;
  const remaining = Math.max(0, params.goal - params.stamps);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://stamply.app";
  const url = params.cardUrl || `${origin}/card?src=wa`;

  const text = isTargetComplete
    ? `🎉 *¡Felicidades, ${params.customerName}!* Tu tarjeta de lealtad en *${params.venue}* está COMPLETA (${params.stamps}/${params.goal} ${params.unitPlural}).\n\n🏆 *¡Has ganado: ${params.reward}!*\nPresenta tu tarjeta en tu próxima visita para canjear tu premio.\n\n📲 Ver tarjeta en vivo:\n${url}`
    : `👋 *¡Hola ${params.customerName}!* Acumulaste un nuevo sello en *${params.venue}*.\n\n⭐ *Progreso:* ${params.stamps}/${params.goal} ${params.unitPlural}.\n✨ *Te faltan:* solo ${remaining} para ganar tu *${params.reward}*.\n\n📲 Ver tarjeta en vivo:\n${url}`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

export function getWhatsAppReactivationUrl(params: {
  phone: string;
  customerName: string;
  venue: string;
  stamps: number;
  goal: number;
  reward: string;
  unitPlural: string;
  cardUrl?: string;
}): string {
  const cleanPhone = params.phone.replace(/[^0-9]/g, "");
  const origin = typeof window !== "undefined" ? window.location.origin : "https://stamply.app";
  const url = params.cardUrl || `${origin}/card?src=wa`;

  const text = `👋 *¡Hola ${params.customerName}!* Te extrañamos en *${params.venue}*.\n\nTienes *${params.stamps} sellos* acumulados esperando por ti. ¡Visítanos pronto para completar tu tarjeta y llevarte tu *${params.reward}* 🎁!\n\n📲 Consulta tus sellos aquí:\n${url}`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
