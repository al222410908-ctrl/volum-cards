import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { BIZ_ORDER, BUSINESSES, type BizId, type BusinessPreset, type StampGoal } from "./businesses";
import { addStamp, clampToGoal, redeem, type Balance, type RedeemResult, type StampResult } from "./loyalty";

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

export const HERO_CUSTOMER_ID = "c-001";

export interface Rules {
  venue: string;
  goal: StampGoal;
  unit: string;
  unitPlural: string;
  reward: string;
  placeId: string;
}

export type TxnSource = "pos" | "card" | "admin";
export interface Txn {
  id: string;
  customerId: string;
  kind: "stamp" | "redeem";
  at: number;
  source: TxnSource;
}

interface State {
  bizId: BizId;
  rules: Record<BizId, Rules>;
  balances: Record<BizId, Record<string, Balance>>;
  txns: Record<BizId, Txn[]>;
}

export const EMPTY_BALANCE: Balance = { stamps: 0, redeemed: 0, lastVisit: 0, lastStampAt: 0 };

const STORAGE_KEY = "volumcards:v1";
const HOUR = 3_600_000;

function presetRules(p: BusinessPreset): Rules {
  return {
    venue: p.venue,
    goal: p.goal,
    unit: p.unit,
    unitPlural: p.unitPlural,
    reward: p.reward,
    placeId: p.placeId,
  };
}

function seed(now: number): State {
  const rules = {} as State["rules"];
  const balances = {} as State["balances"];
  const txns = {} as State["txns"];
  BIZ_ORDER.forEach((id, bi) => {
    const r = presetRules(BUSINESSES[id]);
    rules[id] = r;
    balances[id] = {};
    CUSTOMERS.forEach((c, i) => {
      const stamps = c.id === HERO_CUSTOMER_ID ? r.goal - 2 : (i * 3 + bi * 2) % (r.goal + 1);
      const lastVisit = now - ((i * 7 + bi * 3) % 40) * HOUR - i * 13 * 60_000;
      balances[id][c.id] = { stamps, redeemed: (i * 5 + bi) % 7, lastVisit, lastStampAt: 0 };
    });
    txns[id] = [3, 5, 8, 2, 11].map((ci, k) => ({
      id: `seed-${id}-${k}`,
      customerId: CUSTOMERS[ci]!.id,
      kind: k === 2 ? "redeem" : "stamp",
      at: now - (k + 1) * 9 * 60_000,
      source: "pos",
    }));
  });
  return { bizId: "coffee", rules, balances, txns };
}

interface Ctx {
  ready: boolean;
  bizId: BizId;
  preset: BusinessPreset;
  rules: Rules;
  balances: Record<string, Balance>;
  balanceOf: (customerId: string) => Balance;
  txns: Txn[];
  setBiz: (id: BizId) => void;
  stamp: (customerId: string, source: TxnSource, opts?: { enforceCooldown?: boolean }) => StampResult;
  redeemReward: (customerId: string, source: TxnSource) => RedeemResult;
  updateRules: (patch: Partial<Rules>) => void;
  resetDemo: () => void;
}

const VolumContext = createContext<Ctx | null>(null);

export function VolumProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => seed(0));
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let next = seed(Date.now());
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) next = { ...next, ...(JSON.parse(raw) as State) };
    } catch {
      /* ignore corrupted storage */
    }
    setState(next);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, ready]);

  useEffect(() => {
    document.documentElement.dataset["biz"] = state.bizId;
  }, [state.bizId]);

  const setBiz = useCallback((id: BizId) => setState((s) => ({ ...s, bizId: id })), []);

  const pushTxn = (s: State, t: Omit<Txn, "id" | "at">, at: number): Txn[] =>
    [{ ...t, id: `${at}-${Math.random().toString(36).slice(2, 7)}`, at }, ...s.txns[s.bizId]].slice(0, 40);

  const stamp = useCallback<Ctx["stamp"]>((customerId, source, opts) => {
    const s = stateRef.current;
    const now = Date.now();
    const b = s.balances[s.bizId][customerId] ?? EMPTY_BALANCE;
    const res = addStamp(b, s.rules[s.bizId].goal, now, opts);
    if (res.ok) {
      const next: State = {
        ...s,
        balances: { ...s.balances, [s.bizId]: { ...s.balances[s.bizId], [customerId]: res.balance } },
        txns: { ...s.txns, [s.bizId]: pushTxn(s, { customerId, kind: "stamp", source }, now) },
      };
      stateRef.current = next;
      setState(next);
    }
    return res;
  }, []);

  const redeemReward = useCallback<Ctx["redeemReward"]>((customerId, source) => {
    const s = stateRef.current;
    const now = Date.now();
    const b = s.balances[s.bizId][customerId] ?? EMPTY_BALANCE;
    const res = redeem(b, s.rules[s.bizId].goal, now);
    if (res.ok) {
      const next: State = {
        ...s,
        balances: { ...s.balances, [s.bizId]: { ...s.balances[s.bizId], [customerId]: res.balance } },
        txns: { ...s.txns, [s.bizId]: pushTxn(s, { customerId, kind: "redeem", source }, now) },
      };
      stateRef.current = next;
      setState(next);
    }
    return res;
  }, []);

  const updateRules = useCallback((patch: Partial<Rules>) => {
    setState((s) => {
      const rules = { ...s.rules[s.bizId], ...patch };
      const clamped = Object.fromEntries(
        Object.entries(s.balances[s.bizId]).map(([cid, b]) => [
          cid,
          { ...b, stamps: clampToGoal(b.stamps, rules.goal) },
        ]),
      );
      return {
        ...s,
        rules: { ...s.rules, [s.bizId]: rules },
        balances: { ...s.balances, [s.bizId]: clamped },
      };
    });
  }, []);

  const resetDemo = useCallback(() => {
    setState((s) => ({ ...seed(Date.now()), bizId: s.bizId }));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      bizId: state.bizId,
      preset: BUSINESSES[state.bizId],
      rules: state.rules[state.bizId],
      balances: state.balances[state.bizId],
      balanceOf: (id: string) => state.balances[state.bizId][id] ?? EMPTY_BALANCE,
      txns: state.txns[state.bizId],
      setBiz,
      stamp,
      redeemReward,
      updateRules,
      resetDemo,
    }),
    [ready, state, setBiz, stamp, redeemReward, updateRules, resetDemo],
  );

  return <VolumContext.Provider value={value}>{children}</VolumContext.Provider>;
}

export function useVolum() {
  const ctx = useContext(VolumContext);
  if (!ctx) throw new Error("useVolum must be used inside VolumProvider");
  return ctx;
}

export function customerById(id: string) {
  return CUSTOMERS.find((c) => c.id === id);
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
  return `VC-${bizId.slice(0, 3).toUpperCase()}-${customerId.replace("c-", "")}7`;
}
