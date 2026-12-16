import {
  PLANS,
  type BillingInterval,
  type BillingProviderId,
  type PlanId,
  type SubscriptionState,
} from "../lib/billing";
import { type BizId, type StampGoal } from "../lib/businesses";
import { type TxnSource } from "../lib/store";
import { db, verifySessionToken, type SessionClaims } from "./db";

function resolveCorsOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  const configured = process.env.APP_URL;
  if (configured && origin === configured) return origin;
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return origin;
  if (configured) return configured;
  return origin || "http://localhost:8080";
}

function requireAuth(
  request: Request,
  targetBizId?: string,
): { ok: true; session: SessionClaims } | { ok: false; status: number; error: string } {
  const header = request.headers.get("authorization") || "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  const session = verifySessionToken(token);
  if (!session) {
    return { ok: false, status: 401, error: "Sesión requerida o token expirado" };
  }
  if (targetBizId && session.bizId !== targetBizId) {
    return { ok: false, status: 403, error: "No tienes permisos sobre este comercio" };
  }
  return { ok: true, session };
}

export async function handleApiRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  const corsHeaders = {
    "Access-Control-Allow-Origin": resolveCorsOrigin(request),
    "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  // 1. Health check
  if (path === "/api/health") {
    return Response.json(
      { ok: true, engine: "Volum Stamply Backend v2.0", timestamp: Date.now() },
      { headers: corsHeaders },
    );
  }

  // Auth: List demo merchants
  if (path === "/api/auth/merchants" && method === "GET") {
    const merchants = db.getMerchants();
    return Response.json({ ok: true, merchants }, { headers: corsHeaders });
  }

  // Auth: Login
  if (path === "/api/auth/login" && method === "POST") {
    try {
      const body = (await request.json()) as { email: string; password?: string };
      if (!body.email) {
        return Response.json(
          { ok: false, error: "Ingresa tu correo electrónico" },
          { status: 400, headers: corsHeaders },
        );
      }
      const res = db.authenticate(body.email, body.password);
      return Response.json(res, { status: res.ok ? 200 : 401, headers: corsHeaders });
    } catch {
      return Response.json(
        { ok: false, error: "Petición inválida" },
        { status: 400, headers: corsHeaders },
      );
    }
  }

  // Auth: Register
  if (path === "/api/auth/register" && method === "POST") {
    try {
      const body = (await request.json()) as {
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
      };

      if (!body.email || !body.venue || !body.reward || !body.goal) {
        return Response.json(
          {
            ok: false,
            error:
              "Faltan campos obligatorios para registrar el comercio (email, venue, reward, goal)",
          },
          { status: 400, headers: corsHeaders },
        );
      }

      const res = db.registerMerchant(body);
      return Response.json(res, { status: res.ok ? 201 : 400, headers: corsHeaders });
    } catch {
      return Response.json(
        { ok: false, error: "Petición de registro inválida" },
        { status: 400, headers: corsHeaders },
      );
    }
  }

  // 2. GET /api/state?bizId=coffee
  if (path === "/api/state" && method === "GET") {
    const bizId = (url.searchParams.get("bizId") as BizId) || "coffee";
    const state = db.getState(bizId);
    return Response.json({ ok: true, state }, { headers: corsHeaders });
  }

  // 3. POST /api/pos/stamp
  if (path === "/api/pos/stamp" && method === "POST") {
    try {
      const body = (await request.json()) as {
        bizId: BizId;
        customerId: string;
        source?: TxnSource;
        enforceCooldown?: boolean;
        stampedBy?: string;
        count?: number;
        milestoneAt?: number;
      };

      if (!body.bizId || !body.customerId) {
        return Response.json(
          { ok: false, error: "Faltan parámetros requeridos (bizId, customerId)" },
          { status: 400, headers: corsHeaders },
        );
      }

      const auth = requireAuth(request, body.bizId);
      if (!auth.ok) {
        return Response.json(
          { ok: false, error: auth.error },
          { status: auth.status, headers: corsHeaders },
        );
      }

      const res = db.recordStamp(body.bizId, body.customerId, body.source || "pos", {
        enforceCooldown: body.enforceCooldown,
        stampedBy: body.stampedBy,
        count: body.count,
        milestoneAt: body.milestoneAt,
      });

      return Response.json(res, { status: res.ok ? 200 : 400, headers: corsHeaders });
    } catch {
      return Response.json(
        { ok: false, error: "Cuerpo de petición inválido" },
        { status: 400, headers: corsHeaders },
      );
    }
  }

  // 4. POST /api/pos/redeem
  if (path === "/api/pos/redeem" && method === "POST") {
    try {
      const body = (await request.json()) as {
        bizId: BizId;
        customerId: string;
        source?: TxnSource;
        stampedBy?: string;
      };

      if (!body.bizId || !body.customerId) {
        return Response.json(
          { ok: false, error: "Faltan parámetros requeridos (bizId, customerId)" },
          { status: 400, headers: corsHeaders },
        );
      }

      const auth = requireAuth(request, body.bizId);
      if (!auth.ok) {
        return Response.json(
          { ok: false, error: auth.error },
          { status: auth.status, headers: corsHeaders },
        );
      }

      const res = db.recordRedeem(body.bizId, body.customerId, body.source || "pos", {
        stampedBy: body.stampedBy,
      });
      return Response.json(res, { status: res.ok ? 200 : 400, headers: corsHeaders });
    } catch {
      return Response.json(
        { ok: false, error: "Cuerpo de petición inválido" },
        { status: 400, headers: corsHeaders },
      );
    }
  }

  // Apple Wallet Pass Manifest
  if (path === "/api/wallet/apple-pass" && method === "GET") {
    const bizId = (url.searchParams.get("bizId") as BizId) || "coffee";
    const customerId = url.searchParams.get("customerId") || "c-001";
    const pass = db.getApplePassManifest(bizId, customerId);
    return Response.json(pass, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="pass-${bizId}-${customerId}.json"`,
      },
    });
  }

  // Google Wallet Pass Manifest
  if (path === "/api/wallet/google-pass" && method === "GET") {
    const bizId = (url.searchParams.get("bizId") as BizId) || "coffee";
    const customerId = url.searchParams.get("customerId") || "c-001";
    const pass = db.getGooglePassManifest(bizId, customerId);
    return Response.json(pass, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  }

  // 5. POST /api/admin/rules
  if (path === "/api/admin/rules" && method === "POST") {
    try {
      const body = (await request.json()) as {
        bizId: BizId;
        patch: Record<string, unknown>;
      };

      if (!body.bizId || !body.patch) {
        return Response.json(
          { ok: false, error: "Faltan parámetros requeridos (bizId, patch)" },
          { status: 400, headers: corsHeaders },
        );
      }

      const auth = requireAuth(request, body.bizId);
      if (!auth.ok) {
        return Response.json(
          { ok: false, error: auth.error },
          { status: auth.status, headers: corsHeaders },
        );
      }

      const updated = db.updateRules(body.bizId, body.patch);
      return Response.json({ ok: true, rules: updated }, { headers: corsHeaders });
    } catch {
      return Response.json(
        { ok: false, error: "Cuerpo de petición inválido" },
        { status: 400, headers: corsHeaders },
      );
    }
  }

  // 6. POST /api/admin/create-biz (Registro autoservicio de nuevos negocios)
  if (path === "/api/admin/create-biz" && method === "POST") {
    try {
      const auth = requireAuth(request);
      if (!auth.ok) {
        return Response.json(
          { ok: false, error: auth.error },
          { status: auth.status, headers: corsHeaders },
        );
      }

      const body = (await request.json()) as {
        venue: string;
        category: string;
        city: string;
        unit: string;
        unitPlural: string;
        reward: string;
        goal: StampGoal;
        placeId?: string;
      };

      if (!body.venue || !body.reward || !body.goal) {
        return Response.json(
          { ok: false, error: "Faltan campos obligatorios (venue, reward, goal)" },
          { status: 400, headers: corsHeaders },
        );
      }

      const result = db.createBusiness({
        venue: body.venue,
        category: body.category || "Comercio Local",
        city: body.city || "México",
        unit: body.unit || "Consumo",
        unitPlural: body.unitPlural || "Consumos",
        reward: body.reward,
        goal: Number(body.goal) as StampGoal,
        placeId: body.placeId,
      });

      return Response.json({ ok: true, business: result }, { status: 201, headers: corsHeaders });
    } catch (e) {
      return Response.json(
        { ok: false, error: "Error procesando el registro del negocio" },
        { status: 400, headers: corsHeaders },
      );
    }
  }

  // 7. GET /api/google-wallet/:bizId/:customerId
  if (path.startsWith("/api/google-wallet/") && method === "GET") {
    const parts = path.split("/").filter(Boolean);
    const bizId = (parts[2] as BizId) || "coffee";
    const customerId = parts[3] || "c-001";
    const state = db.getState(bizId);
    const balance = state.balances[customerId] || { stamps: 0, redeemed: 0 };
    const customer = state.customers.find((c) => c.id === customerId);

    const googleWalletPayload = {
      iss: "stamply-issuer@google-cloud.iam.gserviceaccount.com",
      aud: "google",
      typ: "savetowallet",
      iat: Math.floor(Date.now() / 1000),
      payload: {
        loyaltyObjects: [
          {
            id: `3388000000022222222.${bizId}_${customerId}`,
            classId: `3388000000022222222.${bizId}_loyalty_class`,
            accountName: customer?.name || "Cliente Volum Stamply",
            accountId: customerId,
            loyaltyPoints: {
              label: state.rules ? state.rules.unitPlural : "Puntos",
              balance: {
                int: balance.stamps,
              },
            },
            barcode: {
              type: "QR_CODE",
              value: `stamply://${bizId}/${customerId}`,
              alternateText: customerId,
            },
            state: "ACTIVE",
          },
        ],
      },
    };

    return Response.json(
      { ok: true, googleWalletPayload, saveUrl: `https://pay.google.com/gp/v/save/${customerId}` },
      { headers: corsHeaders },
    );
  }

  // 7b. POST /api/billing/checkout (Adaptador intercambiable: Stripe, Mercado Pago, Conekta o pasarela propia)
  if (path === "/api/billing/checkout" && method === "POST") {
    try {
      const body = (await request.json()) as {
        bizId: string;
        planId: PlanId;
        interval?: BillingInterval;
        provider?: BillingProviderId;
        email?: string;
      };

      const plan = PLANS[body.planId];
      if (!body.bizId || !plan) {
        return Response.json(
          { ok: false, error: "Plan o comercio inválido" },
          { status: 400, headers: corsHeaders },
        );
      }

      const interval: BillingInterval = body.interval === "annual" ? "annual" : "monthly";
      const provider: BillingProviderId =
        body.provider ?? (process.env.BILLING_PROVIDER as BillingProviderId) ?? "stripe";
      const amountMxn = interval === "annual" ? plan.priceAnnualMxn : plan.priceMonthlyMxn;
      const appUrl = process.env.APP_URL || `${url.protocol}//${url.host}`;

      // 1. Pasarela Stripe en vivo si STRIPE_SECRET_KEY está configurada
      if (provider === "stripe" && process.env.STRIPE_SECRET_KEY && amountMxn > 0) {
        const stripeParams = new URLSearchParams({
          mode: "subscription",
          success_url: `${appUrl}/admin/plan?checkout=success&plan=${plan.id}&interval=${interval}`,
          cancel_url: `${appUrl}/admin/plan?checkout=canceled`,
          "line_items[0][quantity]": "1",
          "line_items[0][price_data][currency]": "mxn",
          "line_items[0][price_data][unit_amount]": String(amountMxn * 100),
          "line_items[0][price_data][product_data][name]": `Volum Stamply ${plan.name}`,
          "line_items[0][price_data][recurring][interval]":
            interval === "annual" ? "year" : "month",
          "metadata[bizId]": body.bizId,
          "metadata[planId]": plan.id,
        });
        if (body.email) stripeParams.set("customer_email", body.email);

        const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: stripeParams.toString(),
        });
        const stripeJson = (await stripeRes.json()) as {
          url?: string;
          error?: { message?: string };
        };
        if (stripeRes.ok && stripeJson.url) {
          return Response.json(
            { ok: true, mode: "live_redirect", provider: "stripe", checkoutUrl: stripeJson.url },
            { headers: corsHeaders },
          );
        }
        return Response.json(
          { ok: false, error: stripeJson.error?.message || "No se pudo iniciar sesión en Stripe" },
          { status: 502, headers: corsHeaders },
        );
      }

      // 2. Pasarela Mercado Pago en vivo si MP_ACCESS_TOKEN está configurada
      if (provider === "mercadopago" && process.env.MP_ACCESS_TOKEN && amountMxn > 0) {
        const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: [
              {
                title: `Volum Stamply ${plan.name} (${interval === "annual" ? "Anual" : "Mensual"})`,
                quantity: 1,
                currency_id: "MXN",
                unit_price: amountMxn,
              },
            ],
            payer: body.email ? { email: body.email } : undefined,
            external_reference: `${body.bizId}:${plan.id}:${interval}`,
            back_urls: {
              success: `${appUrl}/admin/plan?checkout=success&plan=${plan.id}&interval=${interval}`,
              failure: `${appUrl}/admin/plan?checkout=canceled`,
              pending: `${appUrl}/admin/plan?checkout=pending`,
            },
            auto_return: "approved",
          }),
        });
        const mpJson = (await mpRes.json()) as { init_point?: string; message?: string };
        if (mpRes.ok && mpJson.init_point) {
          return Response.json(
            {
              ok: true,
              mode: "live_redirect",
              provider: "mercadopago",
              checkoutUrl: mpJson.init_point,
            },
            { headers: corsHeaders },
          );
        }
        return Response.json(
          { ok: false, error: mpJson.message || "No se pudo iniciar checkout en Mercado Pago" },
          { status: 502, headers: corsHeaders },
        );
      }

      // 3. Pasarela propia / enlace externo
      if (provider === "custom" && process.env.CUSTOM_CHECKOUT_URL && amountMxn > 0) {
        const customUrl = new URL(process.env.CUSTOM_CHECKOUT_URL);
        customUrl.searchParams.set("bizId", body.bizId);
        customUrl.searchParams.set("planId", plan.id);
        customUrl.searchParams.set("interval", interval);
        customUrl.searchParams.set("amount", String(amountMxn));
        return Response.json(
          {
            ok: true,
            mode: "live_redirect",
            provider: "custom",
            checkoutUrl: customUrl.toString(),
          },
          { headers: corsHeaders },
        );
      }

      // 4. Modo sandbox / prueba inmediata cuando aún no hay llaves productivas cargadas
      const now = Date.now();
      const periodDays = interval === "annual" ? 365 : 30;
      const subscription: SubscriptionState = {
        planId: plan.id,
        interval,
        status: "active",
        provider,
        currentPeriodEnd: now + periodDays * 86_400_000,
      };
      return Response.json(
        { ok: true, mode: "sandbox_activated", provider, subscription },
        { headers: corsHeaders },
      );
    } catch {
      return Response.json(
        { ok: false, error: "Error procesando solicitud de suscripción" },
        { status: 400, headers: corsHeaders },
      );
    }
  }

  // 8. GET /api/events (Server-Sent Events para sincronización en tiempo real)
  if (path === "/api/events" && method === "GET") {
    const bizId = url.searchParams.get("bizId") || "coffee";
    let cleanup: (() => void) | null = null;

    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();

        controller.enqueue(
          encoder.encode(
            `event: connected\ndata: ${JSON.stringify({ bizId, time: Date.now() })}\n\n`,
          ),
        );

        const unsubscribe = db.subscribe(bizId, (event, payload) => {
          try {
            const message = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
            controller.enqueue(encoder.encode(message));
          } catch {
            cleanup?.();
          }
        });

        const pingInterval = setInterval(() => {
          try {
            controller.enqueue(encoder.encode(`: ping\n\n`));
          } catch {
            cleanup?.();
          }
        }, 25000);

        cleanup = () => {
          clearInterval(pingInterval);
          unsubscribe();
          cleanup = null;
        };
      },
      cancel() {
        cleanup?.();
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  return Response.json(
    { ok: false, error: `Ruta de API no encontrada: ${path}` },
    { status: 404, headers: corsHeaders },
  );
}
