import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  BIZ_ORDER,
  BUSINESSES,
  type BizId,
  type BusinessPreset,
  type StampGoal,
} from "../lib/businesses";
import {
  addStamp,
  clampToGoal,
  redeem,
  type Balance,
  type RedeemResult,
  type StampResult,
} from "../lib/loyalty";
import { CUSTOMERS, type Customer, type Rules, type Txn, type TxnSource } from "../lib/store";

export interface MerchantAccount {
  id: string;
  email: string;
  name: string;
  role: "owner" | "manager" | "cashier";
  bizId: BizId;
  venueName: string;
  password?: string;
  passwordHash?: string;
}

export interface SessionClaims {
  sub: string;
  email: string;
  bizId: BizId;
  role: MerchantAccount["role"];
  exp: number;
}

const TOKEN_SECRET = process.env.AUTH_TOKEN_SECRET || "stamply-dev-session-secret-change-in-prod";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 días

function hashPassword(password: string, salt = crypto.randomBytes(16).toString("hex")): string {
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password: string, account: MerchantAccount): boolean {
  if (!password) return false;
  if (account.passwordHash?.startsWith("scrypt:")) {
    const [, salt, storedHex] = account.passwordHash.split(":");
    if (!salt || !storedHex) return false;
    const derived = crypto.scryptSync(password, salt, 32);
    const stored = Buffer.from(storedHex, "hex");
    return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
  }
  if (account.password) {
    const a = Buffer.from(password, "utf-8");
    const b = Buffer.from(account.password, "utf-8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  return false;
}

export function signSessionToken(
  merchant: Omit<MerchantAccount, "password" | "passwordHash">,
): string {
  const claims: SessionClaims = {
    sub: merchant.id,
    email: merchant.email,
    bizId: merchant.bizId,
    role: merchant.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("base64url");
  return `st_${payload}.${sig}`;
}

export function verifySessionToken(token: string | null | undefined): SessionClaims | null {
  if (!token || !token.startsWith("st_")) return null;
  const raw = token.slice(3);
  const dot = raw.indexOf(".");
  if (dot <= 0) return null;
  const payload = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as SessionClaims;
    if (
      !claims?.sub ||
      !claims?.bizId ||
      typeof claims.exp !== "number" ||
      claims.exp < Date.now()
    ) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export interface DatabaseSchema {
  rules: Record<BizId, Rules>;
  balances: Record<BizId, Record<string, Balance>>;
  txns: Record<BizId, Txn[]>;
  customers: Customer[];
  merchants: MerchantAccount[];
}

export const DEFAULT_MERCHANTS: MerchantAccount[] = [
  {
    id: "m-001",
    email: "juan@cafetueste.com",
    name: "Juanito Pérez",
    role: "owner",
    bizId: "coffee",
    venueName: "Tueste Norte",
    password: "password123",
  },
  {
    id: "m-002",
    email: "clara@huellavet.com",
    name: "Clarita Gómez",
    role: "owner",
    bizId: "vet",
    venueName: "Huella Clínica",
    password: "password123",
  },
  {
    id: "m-003",
    email: "carlos@navajaco.com",
    name: "Carlos Mendoza",
    role: "owner",
    bizId: "barber",
    venueName: "Navaja & Co.",
    password: "password123",
  },
  {
    id: "m-004",
    email: "rodrigo@forjastudio.com",
    name: "Rodrigo Alba",
    role: "owner",
    bizId: "gym",
    venueName: "Forja Studio",
    password: "password123",
  },
  {
    id: "m-005",
    email: "elena@brumaspa.com",
    name: "Elena Ramos",
    role: "owner",
    bizId: "spa",
    venueName: "Bruma Spa",
    password: "password123",
  },
  {
    id: "m-006",
    email: "valentina@atelierlumen.com",
    name: "Valentina Solís",
    role: "owner",
    bizId: "boutique",
    venueName: "Atelier Lumen",
    password: "password123",
  },
];

const IS_TEST = Boolean(process.env.VITEST || process.env.NODE_ENV === "test");
const DATA_DIR = IS_TEST
  ? path.join(os.tmpdir(), "stamply-tests")
  : process.env.VERCEL
    ? "/tmp"
    : path.resolve(process.cwd(), "data");
const DB_FILE = path.resolve(
  DATA_DIR,
  IS_TEST ? `stamply-test-db-${process.pid}.json` : "volumcards-db.json",
);

function ensureDirectoryExistence(filePath: string) {
  const dirname = path.dirname(filePath);
  if (!fs.existsSync(dirname)) {
    fs.mkdirSync(dirname, { recursive: true });
  }
}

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

function seedDatabase(now = Date.now()): DatabaseSchema {
  const rules = {} as DatabaseSchema["rules"];
  const balances = {} as DatabaseSchema["balances"];
  const txns = {} as DatabaseSchema["txns"];
  const HOUR = 3_600_000;

  BIZ_ORDER.forEach((id, bi) => {
    const r = presetRules(BUSINESSES[id]);
    rules[id] = r;
    balances[id] = {};

    CUSTOMERS.forEach((c, i) => {
      const stamps = c.id === "c-001" ? r.goal - 2 : (i * 3 + bi * 2) % (r.goal + 1);
      const lastVisit = now - ((i * 7 + bi * 3) % 40) * HOUR - i * 13 * 60_000;
      balances[id][c.id] = { stamps, redeemed: (i * 5 + bi) % 7, lastVisit, lastStampAt: 0 };
    });

    txns[id] = [3, 5, 8, 2, 11].map((ci, k) => ({
      id: `seed-${id}-${k}`,
      customerId: CUSTOMERS[ci]!.id,
      kind: (k === 2 ? "redeem" : "stamp") as "stamp" | "redeem",
      at: now - (k + 1) * 9 * 60_000,
      source: "pos" as TxnSource,
    }));
  });

  return {
    rules,
    balances,
    txns,
    customers: CUSTOMERS,
    merchants: DEFAULT_MERCHANTS,
  };
}

class BackendDatabase {
  private data: DatabaseSchema;
  private sseClients: Map<string, Set<(event: string, payload: unknown) => void>> = new Map();

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        const parsed = JSON.parse(raw) as DatabaseSchema;
        if (!parsed.merchants || parsed.merchants.length === 0) {
          parsed.merchants = DEFAULT_MERCHANTS;
          this.save(parsed);
        }
        return parsed;
      }
      const seedFile = path.resolve(process.cwd(), "data", "volumcards-db.json");
      if (fs.existsSync(seedFile)) {
        const raw = fs.readFileSync(seedFile, "utf-8");
        const parsed = JSON.parse(raw) as DatabaseSchema;
        this.save(parsed);
        return parsed;
      }
    } catch (e) {
      console.warn("[Backend DB] No se pudo leer volumcards-db.json, usando seed inicial:", e);
    }
    const initial = seedDatabase();
    this.save(initial);
    return initial;
  }

  private save(data = this.data) {
    try {
      ensureDirectoryExistence(DB_FILE);
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
    } catch (e) {
      console.error("[Backend DB] Error guardando volumcards-db.json:", e);
    }
  }

  public getState(bizId?: BizId) {
    if (!bizId) return this.data;
    return {
      bizId,
      rules:
        this.data.rules[bizId] ?? (BUSINESSES[bizId] ? presetRules(BUSINESSES[bizId]) : undefined),
      balances: this.data.balances[bizId] ?? {},
      txns: this.data.txns[bizId] ?? [],
      customers: this.data.customers,
    };
  }

  public createBusiness(input: {
    venue: string;
    category: string;
    city: string;
    unit: string;
    unitPlural: string;
    reward: string;
    goal: StampGoal;
    placeId?: string;
  }) {
    const slug =
      input.venue
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || `biz-${Date.now()}`;
    const bizId = slug as BizId;
    const rules: Rules = {
      venue: input.venue,
      goal: input.goal,
      unit: input.unit,
      unitPlural: input.unitPlural,
      reward: input.reward,
      placeId: input.placeId || `ChIJ-${slug}`,
    };

    this.data.rules[bizId] = rules;
    if (!this.data.balances[bizId]) this.data.balances[bizId] = {};
    if (!this.data.txns[bizId]) this.data.txns[bizId] = [];

    // Sembrar cliente hero para pruebas inmediatas
    this.data.balances[bizId]["c-001"] = {
      stamps: Math.max(0, rules.goal - 2),
      redeemed: 1,
      lastVisit: Date.now() - 3600000,
      lastStampAt: 0,
    };

    this.save();
    this.broadcast(bizId, "business_created", { bizId, rules });
    return { bizId, rules };
  }

  public recordStamp(
    bizId: BizId,
    customerId: string,
    source: TxnSource = "pos",
    opts: {
      enforceCooldown?: boolean;
      stampedBy?: string;
      count?: number;
      milestoneAt?: number;
    } = {},
  ): StampResult & { txn?: Txn } {
    const now = Date.now();
    const rules =
      this.data.rules[bizId] ?? (BUSINESSES[bizId] ? presetRules(BUSINESSES[bizId]) : undefined);
    if (!rules) {
      return { ok: false, reason: "full" };
    }
    const currentBalance = this.data.balances[bizId]?.[customerId] ?? {
      stamps: 0,
      redeemed: 0,
      lastVisit: 0,
      lastStampAt: 0,
    };

    const res = addStamp(currentBalance, rules.goal, now, {
      enforceCooldown: opts.enforceCooldown,
      count: opts.count,
      milestoneAt: opts.milestoneAt ?? rules.milestoneAt,
    });
    if (!res.ok) {
      return res;
    }

    if (!this.data.balances[bizId]) this.data.balances[bizId] = {};
    this.data.balances[bizId][customerId] = res.balance;

    const txn: Txn = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      customerId,
      kind: "stamp",
      at: now,
      source,
      stampedBy: opts.stampedBy,
    };

    if (!this.data.txns[bizId]) this.data.txns[bizId] = [];
    this.data.txns[bizId] = [txn, ...this.data.txns[bizId]].slice(0, 50);

    this.save();
    this.broadcast(bizId, "stamp", { bizId, customerId, balance: res.balance, txn });

    return { ...res, txn };
  }

  public recordRedeem(
    bizId: BizId,
    customerId: string,
    source: TxnSource = "pos",
    opts: { stampedBy?: string } = {},
  ): RedeemResult & { txn?: Txn; placeId?: string } {
    const now = Date.now();
    const rules = this.data.rules[bizId] ?? presetRules(BUSINESSES[bizId]);
    const currentBalance = this.data.balances[bizId]?.[customerId] ?? {
      stamps: 0,
      redeemed: 0,
      lastVisit: 0,
      lastStampAt: 0,
    };

    const res = redeem(currentBalance, rules.goal, now);
    if (!res.ok) {
      return res;
    }

    if (!this.data.balances[bizId]) this.data.balances[bizId] = {};
    this.data.balances[bizId][customerId] = res.balance;

    const txn: Txn = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      customerId,
      kind: "redeem",
      at: now,
      source,
      stampedBy: opts.stampedBy,
    };

    if (!this.data.txns[bizId]) this.data.txns[bizId] = [];
    this.data.txns[bizId] = [txn, ...this.data.txns[bizId]].slice(0, 50);

    this.save();
    this.broadcast(bizId, "redeem", {
      bizId,
      customerId,
      balance: res.balance,
      txn,
      placeId: rules.placeId,
    });

    return { ...res, txn, placeId: rules.placeId };
  }

  public updateRules(bizId: BizId, patch: Partial<Rules>) {
    const current = this.data.rules[bizId] ?? presetRules(BUSINESSES[bizId]);
    const updated: Rules = { ...current, ...patch };
    this.data.rules[bizId] = updated;

    if (this.data.balances[bizId]) {
      Object.keys(this.data.balances[bizId]).forEach((cid) => {
        const b = this.data.balances[bizId][cid];
        if (b) {
          b.stamps = clampToGoal(b.stamps, updated.goal);
        }
      });
    }

    this.save();
    this.broadcast(bizId, "rules_updated", { bizId, rules: updated });
    return updated;
  }

  public getMerchants(): Omit<MerchantAccount, "password" | "passwordHash">[] {
    return (this.data.merchants || DEFAULT_MERCHANTS).map(
      ({ password: _, passwordHash: _h, ...rest }) => rest,
    );
  }

  public authenticate(
    email: string,
    password?: string,
  ): {
    ok: boolean;
    merchant?: Omit<MerchantAccount, "password" | "passwordHash">;
    token?: string;
    error?: string;
  } {
    const list = this.data.merchants || DEFAULT_MERCHANTS;
    const cleanEmail = email.trim().toLowerCase();
    const merchant = list.find((m) => m.email.toLowerCase() === cleanEmail);
    if (!merchant) {
      return { ok: false, error: "No existe una cuenta registrada con este correo electrónico." };
    }
    if (!password || !verifyPassword(password, merchant)) {
      return { ok: false, error: "Contraseña incorrecta." };
    }
    // Migrar contraseña en texto plano a hash scrypt automáticamente
    if (merchant.password && !merchant.passwordHash) {
      merchant.passwordHash = hashPassword(password);
      delete merchant.password;
      this.save();
    }
    const { password: _, passwordHash: _h, ...cleanMerchant } = merchant;
    const token = signSessionToken(cleanMerchant);
    return { ok: true, merchant: cleanMerchant, token };
  }

  public registerMerchant(input: {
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
  }): {
    ok: boolean;
    merchant?: Omit<MerchantAccount, "password" | "passwordHash">;
    token?: string;
    business?: { bizId: BizId; rules: Rules };
    error?: string;
  } {
    const cleanEmail = input.email.trim().toLowerCase();
    if (!input.password || input.password.length < 6) {
      return { ok: false, error: "La contraseña debe tener al menos 6 caracteres." };
    }
    if (!this.data.merchants) this.data.merchants = [...DEFAULT_MERCHANTS];

    if (this.data.merchants.some((m) => m.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: "Ya existe un negocio registrado con este correo." };
    }

    const biz = this.createBusiness({
      venue: input.venue,
      category: input.category,
      city: input.city,
      unit: input.unit,
      unitPlural: input.unitPlural,
      reward: input.reward,
      goal: input.goal,
      placeId: input.placeId,
    });

    const newMerchant: MerchantAccount = {
      id: `m-${Date.now().toString(36)}`,
      email: cleanEmail,
      name: input.name || "Propietario",
      role: "owner",
      bizId: biz.bizId,
      venueName: input.venue,
      passwordHash: hashPassword(input.password),
    };

    this.data.merchants.push(newMerchant);
    this.save();

    const { password: _, passwordHash: _h, ...cleanMerchant } = newMerchant;
    const token = signSessionToken(cleanMerchant);
    return { ok: true, merchant: cleanMerchant, token, business: biz };
  }

  public getApplePassManifest(bizId: BizId, customerId: string) {
    const rules = this.data.rules[bizId] ??
      (BUSINESSES[bizId] ? presetRules(BUSINESSES[bizId]) : undefined) ?? {
        venue: "Mi Negocio",
        goal: 8,
        unit: "Consumo",
        unitPlural: "Consumos",
        reward: "Premio de fidelidad",
        placeId: `ChIJ-${bizId}`,
      };
    const balance = this.data.balances[bizId]?.[customerId] ?? {
      stamps: 0,
      redeemed: 0,
      lastVisit: 0,
      lastStampAt: 0,
    };
    const customer = this.data.customers.find((c) => c.id === customerId) || {
      id: customerId,
      name: "Cliente VIP",
      phone: "",
      tier: "Silver" as const,
    };
    const serial = `ST-${bizId.toUpperCase()}-${customerId.replace("c-", "")}`;

    return {
      formatVersion: 1,
      passTypeIdentifier: "pass.com.stamply.loyalty",
      serialNumber: serial,
      teamIdentifier: "STAMPLY",
      organizationName: rules.venue,
      description: `Tarjeta de Lealtad - ${rules.venue}`,
      logoText: rules.venue,
      foregroundColor: "rgb(255, 255, 255)",
      backgroundColor: "rgb(15, 17, 23)",
      labelColor: "rgb(245, 158, 11)",
      relevantText: `Estás cerca de ${rules.venue}. ¡Toca para ver tus sellos!`,
      locations: [
        {
          latitude: 19.432608,
          longitude: -99.133209,
          relevantText: `Estás en ${rules.venue}. ¡Presenta tu tarjeta!`,
        },
      ],
      barcodes: [
        {
          format: "PKBarcodeFormatQR",
          message: `https://stamply.app/card?bizId=${bizId}&c=${customerId}`,
          messageEncoding: "iso-8859-1",
          altText: serial,
        },
      ],
      storeCard: {
        headerFields: [
          {
            key: "stamps_header",
            label: "PROGRESO",
            value: `${balance.stamps} / ${rules.goal}`,
          },
        ],
        primaryFields: [
          {
            key: "balance",
            label: (rules.unitPlural || "Consumos").toUpperCase(),
            value: `${balance.stamps}`,
          },
        ],
        secondaryFields: [
          {
            key: "customer_name",
            label: "CLIENTE",
            value: customer.name,
          },
          {
            key: "reward",
            label: "PREMIO AL COMPLETAR",
            value: rules.reward,
          },
        ],
        auxiliaryFields: [
          {
            key: "redeemed_count",
            label: "PREMIOS CANJEADOS",
            value: `${balance.redeemed || 0}`,
          },
        ],
      },
    };
  }

  public getGooglePassManifest(bizId: BizId, customerId: string) {
    const rules = this.data.rules[bizId] ??
      (BUSINESSES[bizId] ? presetRules(BUSINESSES[bizId]) : undefined) ?? {
        venue: "Mi Negocio",
        goal: 8,
        unit: "Consumo",
        unitPlural: "Consumos",
        reward: "Premio de fidelidad",
        placeId: `ChIJ-${bizId}`,
      };
    const balance = this.data.balances[bizId]?.[customerId] ?? {
      stamps: 0,
      redeemed: 0,
      lastVisit: 0,
      lastStampAt: 0,
    };
    const customer = this.data.customers.find((c) => c.id === customerId) || {
      id: customerId,
      name: "Cliente VIP",
      phone: "",
      tier: "Silver" as const,
    };
    const serial = `ST-${bizId.toUpperCase()}-${customerId.replace("c-", "")}`;

    return {
      iss: "stamply-loyalty@google-wallet.iam.gserviceaccount.com",
      aud: "google",
      typ: "savetoandroidpay",
      iat: Math.floor(Date.now() / 1000),
      payload: {
        loyaltyObjects: [
          {
            id: `3388000000022316525.${serial}`,
            classId: `3388000000022316525.${bizId}_loyalty_class`,
            state: "ACTIVE",
            accountId: customer.id,
            accountName: customer.name,
            loyaltyPoints: {
              balance: {
                int: balance.stamps,
              },
              label: rules.unitPlural,
            },
            barcode: {
              type: "QR_CODE",
              value: `https://stamply.app/card?bizId=${bizId}&c=${customerId}`,
              alternateText: serial,
            },
            secondaryLoyaltyPoints: {
              balance: {
                string: rules.reward,
              },
              label: "Premio",
            },
          },
        ],
      },
    };
  }

  public subscribe(bizId: string, listener: (event: string, payload: unknown) => void) {
    if (!this.sseClients.has(bizId)) {
      this.sseClients.set(bizId, new Set());
    }
    this.sseClients.get(bizId)!.add(listener);
    return () => {
      this.sseClients.get(bizId)?.delete(listener);
    };
  }

  private broadcast(bizId: string, event: string, payload: unknown) {
    const clients = this.sseClients.get(bizId);
    if (clients) {
      clients.forEach((listener) => {
        try {
          listener(event, payload);
        } catch {
          // cliente desconectado
        }
      });
    }
  }
}

export const db = new BackendDatabase();
