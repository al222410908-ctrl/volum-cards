import { beforeAll, describe, expect, it } from "vitest";
import { handleApiRequest } from "../server/api";

async function loginAs(email: string, password: string): Promise<string> {
  const req = new Request("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const res = await handleApiRequest(req);
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.token).toBeDefined();
  return body.token as string;
}

describe("Backend API & Persistence Engine", () => {
  let coffeeToken = "";

  beforeAll(async () => {
    coffeeToken = await loginAs("juan@cafetueste.com", "password123");
  });

  it("GET /api/health should respond with ok", async () => {
    const req = new Request("http://localhost:3000/api/health");
    const res = await handleApiRequest(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.engine).toContain("Volum Stamply Backend");
  });

  it("GET /api/state should return business rules, balances and customers", async () => {
    const req = new Request("http://localhost:3000/api/state?bizId=coffee");
    const res = await handleApiRequest(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.state.bizId).toBe("coffee");
    expect(body.state.rules.goal).toBeGreaterThan(0);
    expect(body.state.customers.length).toBeGreaterThan(0);
  });

  it("POST /api/pos/stamp should reject unauthenticated and cross-tenant requests", async () => {
    const unauth = await handleApiRequest(
      new Request("http://localhost:3000/api/pos/stamp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bizId: "coffee", customerId: "c-001" }),
      }),
    );
    expect(unauth.status).toBe(401);

    const crossTenant = await handleApiRequest(
      new Request("http://localhost:3000/api/pos/stamp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${coffeeToken}`,
        },
        body: JSON.stringify({ bizId: "vet", customerId: "c-001" }),
      }),
    );
    expect(crossTenant.status).toBe(403);
  });

  it("POST /api/pos/stamp should record single and double stamps and update balance", async () => {
    const freshCustomerId = `c-stamp-${Date.now()}`;
    const req = new Request("http://localhost:3000/api/pos/stamp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${coffeeToken}`,
      },
      body: JSON.stringify({
        bizId: "coffee",
        customerId: freshCustomerId,
        source: "pos",
        enforceCooldown: false,
        count: 2,
      }),
    });

    const res = await handleApiRequest(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.balance.stamps).toBe(2);
    expect(body.txn.kind).toBe("stamp");
  });

  it("POST /api/pos/stamp should enforce cooldown when requested", async () => {
    const testCustomerId = `c-test-${Date.now()}`;

    const req1 = new Request("http://localhost:3000/api/pos/stamp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${coffeeToken}`,
      },
      body: JSON.stringify({
        bizId: "coffee",
        customerId: testCustomerId,
        source: "pos",
        enforceCooldown: true,
      }),
    });
    const res1 = await handleApiRequest(req1);
    expect(res1.status).toBe(200);

    const req2 = new Request("http://localhost:3000/api/pos/stamp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${coffeeToken}`,
      },
      body: JSON.stringify({
        bizId: "coffee",
        customerId: testCustomerId,
        source: "pos",
        enforceCooldown: true,
      }),
    });
    const res2 = await handleApiRequest(req2);
    expect(res2.status).toBe(400);
    const body2 = await res2.json();
    expect(body2.ok).toBe(false);
    expect(body2.reason).toBe("cooldown");
  });

  it("POST /api/pos/redeem should only redeem when goal is reached", async () => {
    const req = new Request("http://localhost:3000/api/pos/redeem", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${coffeeToken}`,
      },
      body: JSON.stringify({
        bizId: "coffee",
        customerId: "c-009",
        source: "pos",
      }),
    });
    const res = await handleApiRequest(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.reason).toBe("incomplete");
  });

  it("POST /api/admin/create-biz should register a new custom business when authenticated", async () => {
    const req = new Request("http://localhost:3000/api/admin/create-biz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${coffeeToken}`,
      },
      body: JSON.stringify({
        venue: "Tacos El Pastor Test",
        category: "Restaurante & Taquería",
        city: "CDMX",
        unit: "Taco",
        unitPlural: "Tacos",
        reward: "1 Orden de Tacos al Pastor Gratis",
        goal: 6,
      }),
    });
    const res = await handleApiRequest(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.business.rules.venue).toBe("Tacos El Pastor Test");
    expect(body.business.rules.goal).toBe(6);
  });

  it("GET /api/google-wallet/:bizId/:customerId should return Google Wallet payload", async () => {
    const req = new Request("http://localhost:3000/api/google-wallet/coffee/c-001");
    const res = await handleApiRequest(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.googleWalletPayload.typ).toBe("savetowallet");
    expect(body.googleWalletPayload.payload.loyaltyObjects[0].barcode.type).toBe("QR_CODE");
  });

  describe("Merchant Authentication & Tenant Isolation", () => {
    it("GET /api/auth/merchants should return available demo merchants", async () => {
      const req = new Request("http://localhost:3000/api/auth/merchants");
      const res = await handleApiRequest(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.merchants.length).toBeGreaterThan(0);
      expect(body.merchants.some((m: any) => m.email === "juan@cafetueste.com")).toBe(true);
    });

    it("POST /api/auth/login should reject missing or empty passwords", async () => {
      const req = new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "juan@cafetueste.com", password: "" }),
      });
      const res = await handleApiRequest(req);
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.ok).toBe(false);
    });

    it("POST /api/auth/login should authenticate Juanito for coffee shop", async () => {
      const req = new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "juan@cafetueste.com", password: "password123" }),
      });
      const res = await handleApiRequest(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.merchant.name).toBe("Juanito Pérez");
      expect(body.merchant.bizId).toBe("coffee");
      expect(body.token).toBeDefined();
    });

    it("POST /api/auth/login should authenticate Clarita for veterinary clinic", async () => {
      const req = new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "clara@huellavet.com", password: "password123" }),
      });
      const res = await handleApiRequest(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.merchant.name).toBe("Clarita Gómez");
      expect(body.merchant.bizId).toBe("vet");
    });

    it("POST /api/auth/login should reject invalid credentials", async () => {
      const req = new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "inexistente@correo.com", password: "wrong" }),
      });
      const res = await handleApiRequest(req);
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.ok).toBe(false);
      expect(body.error).toContain("No existe");
    });

    it("POST /api/auth/register should register a new merchant and tenant", async () => {
      const uniqueEmail = `owner-${Date.now()}@testpanaderia.com`;
      const req = new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: uniqueEmail,
          password: "password123",
          name: "Doña Lety",
          venue: "Panadería Don Pancho",
          category: "Panadería Artesanal",
          city: "Guadalajara",
          unit: "Pan",
          unitPlural: "Panes",
          reward: "1 Concha de Vainilla",
          goal: 8,
        }),
      });
      const res = await handleApiRequest(req);
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.merchant.name).toBe("Doña Lety");
      expect(body.merchant.email).toBe(uniqueEmail);
      expect(body.token).toBeDefined();
    });

    it("GET /api/wallet/apple-pass should return Apple Wallet pass manifest", async () => {
      const req = new Request(
        "http://localhost:3000/api/wallet/apple-pass?bizId=coffee&customerId=c-001",
      );
      const res = await handleApiRequest(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.passTypeIdentifier).toBe("pass.com.stamply.loyalty");
      expect(body.formatVersion).toBe(1);
      expect(body.locations.length).toBeGreaterThan(0);
      expect(body.barcodes[0].format).toBe("PKBarcodeFormatQR");
    });

    it("GET /api/wallet/google-pass should return Google Wallet loyalty manifest", async () => {
      const req = new Request(
        "http://localhost:3000/api/wallet/google-pass?bizId=coffee&customerId=c-001",
      );
      const res = await handleApiRequest(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.typ).toBe("savetoandroidpay");
      expect(body.payload.loyaltyObjects[0].state).toBe("ACTIVE");
    });

    it("POST /api/pos/stamp should record cashier name in transaction audit", async () => {
      const req = new Request("http://localhost:3000/api/pos/stamp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${coffeeToken}`,
        },
        body: JSON.stringify({
          bizId: "coffee",
          customerId: "c-005",
          source: "pos",
          enforceCooldown: false,
          stampedBy: "Lucía - Caja 2",
        }),
      });
      const res = await handleApiRequest(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.txn.stampedBy).toBe("Lucía - Caja 2");
    });

    it("POST /api/billing/checkout should return swappable provider subscription in sandbox mode", async () => {
      const req = new Request("http://localhost:3000/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bizId: "coffee",
          planId: "pro",
          interval: "monthly",
          provider: "mercadopago",
          email: "juan@cafetueste.com",
        }),
      });
      const res = await handleApiRequest(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.mode).toBe("sandbox_activated");
      expect(body.provider).toBe("mercadopago");
      expect(body.subscription.planId).toBe("pro");
    });
  });
});
