import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  BatteryFull,
  Camera,
  CameraOff,
  ClipboardList,
  Copy,
  Delete,
  DollarSign,
  Gift,
  Lock,
  MessageCircle,
  Plus,
  RotateCcw,
  ScanLine,
  Search,
  ShieldAlert,
  Store,
  UserPlus,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import jsQR from "jsqr";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { StampGrid } from "@/components/volum/StampGrid";
import { useNow } from "@/hooks/use-now";
import { resolveStampIcon } from "@/lib/businesses";
import { fireRewardConfetti } from "@/lib/confetti";
import {
  computeCustomerTier,
  cooldownLeft,
  isComplete,
  isDoubleStampDay,
  STAMP_COOLDOWN_MS,
  UNDO_WINDOW_MS,
} from "@/lib/loyalty";
import { sfx } from "@/lib/sound";
import { ThemeToggle } from "@/lib/theme";
import { supabase } from "@/lib/supabase";
import { verifyTotpCode } from "@/lib/totp";
import {
  ago,
  customerById,
  findCustomerByPhone,
  getAllCustomers,
  getWhatsAppLoyaltyUrl,
  passSerial,
  saveCustomerProfile,
  useVolum,
  type Customer,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pos")({
  validateSearch: (search: Record<string, unknown>) => ({
    bizId: typeof search.bizId === "string" ? search.bizId : undefined,
    pair: typeof search.pair === "string" ? search.pair : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Terminal POS — Volum Stamply" },
      {
        name: "description",
        content: "Escanea la tarjeta del cliente con la cámara y valida sellos en un segundo.",
      },
      { property: "og:title", content: "Terminal POS — Volum Stamply" },
      {
        property: "og:description",
        content:
          "Terminal de cajero para sellar y canjear premios desde cualquier teléfono o tablet.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PosPage,
});

function PosPage() {
  const { bizId: pairedBizParam, pair: pairParam } = Route.useSearch();
  const {
    user,
    ready,
    preset,
    rules,
    balances = {},
    balanceOf,
    txns = [],
    bizId,
    setBiz,
    stamp,
    undoRecentStamp,
    grantWelcomeStamps,
    redeemReward,
    ensurePosPairingCode,
  } = useVolum();
  const navigate = useNavigate();
  const now = useNow(250);
  const [query, setQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [impactKey, setImpactKey] = useState(0);

  // Modo terminal aislada de cajero (dispositivo emparejado sin cuenta del dueño)
  const [isPairedDevice, setIsPairedDevice] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return Boolean(sessionStorage.getItem("stamply:pos_paired_biz"));
  });

  useEffect(() => {
    if (pairedBizParam && pairedBizParam !== bizId) {
      setBiz(pairedBizParam);
    }
    if (pairedBizParam && pairParam) {
      const expected = rules?.posPairingCode;
      if (!expected || expected.toUpperCase() === pairParam.toUpperCase()) {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("stamply:pos_paired_biz", pairedBizParam);
        }
        setIsPairedDevice(true);
      }
    }
  }, [pairedBizParam, pairParam, bizId, setBiz, rules?.posPairingCode]);

  const isCashierOnly = !user && isPairedDevice;

  // Control de sellos por ticket, monto opcional, undo y modales de caja
  const [stampQty, setStampQty] = useState<number>(1);
  const [ticketInput, setTicketInput] = useState<string>("");
  const [lastStampedTxn, setLastStampedTxn] = useState<{
    id: string;
    at: number;
    customerName: string;
    added: number;
  } | null>(null);
  const [kioskOpen, setKioskOpen] = useState(false);
  const [kioskName, setKioskName] = useState("");
  const [kioskPhone, setKioskPhone] = useState("");
  const [kioskSaving, setKioskSaving] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);

  // Control de Cajero y PIN Antifraude
  const [activeCashier, setActiveCashier] = useState<string>(() => {
    if (typeof window === "undefined") return "Caja Principal";
    return sessionStorage.getItem("stamply:pos_cashier") || "Caja Principal";
  });
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    return rules?.requirePinForPos === true;
  });
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  useEffect(() => {
    if (ready && !user && !isPairedDevice && !pairParam) {
      navigate({ to: "/login" });
    }
  }, [ready, user, isPairedDevice, pairParam, navigate]);

  useEffect(() => {
    if (rules?.requirePinForPos || isCashierOnly) {
      const unlockedCashier =
        typeof window !== "undefined" ? sessionStorage.getItem("stamply:pos_cashier") : null;
      if (!unlockedCashier && (rules?.staff || []).some((s) => s.active !== false)) {
        setIsLocked(true);
      }
    } else {
      setIsLocked(false);
    }
  }, [rules?.requirePinForPos, rules?.staff, isCashierOnly]);

  const Icon = preset?.icon || Store;
  const goal = rules?.goal || 8;
  const venue = rules?.venue || "Mi Negocio";
  const reward = rules?.reward || "Premio de Fidelidad";
  const unit = rules?.unit || "Consumo";
  const unitPlural = rules?.unitPlural || "Consumos";

  const [supabaseCustomers, setSupabaseCustomers] = useState<Customer[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const tenantCustomerIdsKey = useMemo(() => Object.keys(balances).sort().join(","), [balances]);

  useEffect(() => {
    const ids = tenantCustomerIdsKey ? tenantCustomerIdsKey.split(",") : [];
    if (ids.length === 0) {
      setSupabaseCustomers([]);
      return;
    }

    supabase
      .from("customers")
      .select("*")
      .in("id", ids)
      .then(({ data, error }) => {
        if (!error && data) {
          setSupabaseCustomers(data as Customer[]);
        }
      })
      .catch(() => {});
  }, [tenantCustomerIdsKey]);

  const allAvailableCustomers = useMemo(() => {
    const allowedIds = new Set(Object.keys(balances));
    const local = getAllCustomers().filter((c) => allowedIds.has(c.id));
    const map = new Map<string, Customer>();
    local.forEach((c) => map.set(c.id, c));
    supabaseCustomers.forEach((c) => {
      if (allowedIds.has(c.id)) map.set(c.id, c);
    });
    return Array.from(map.values());
  }, [supabaseCustomers, balances]);

  const selected = useMemo(
    () =>
      selectedId
        ? (allAvailableCustomers.find((c) => c.id === selectedId) ?? customerById(selectedId))
        : undefined,
    [selectedId, allAvailableCustomers],
  );
  const bal = selectedId ? balanceOf(selectedId) : undefined;
  const complete = bal ? isComplete(bal.stamps, goal) : false;
  const cd = bal && now ? cooldownLeft(bal.lastStampAt, now) : 0;

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleDecodedQr = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text) return;

      // Extraer serial, cid y totp desde stamply://pass/SERIAL?cid=...&totp=...
      let serialMatch = "";
      const passMatch = text.match(/pass\/([^/?#]+)/i);
      if (passMatch) serialMatch = passMatch[1];

      let urlCustId = "";
      const cidMatch = text.match(/[?&](?:cid|customerId)=([^&#]+)/i);
      if (cidMatch) {
        try {
          urlCustId = decodeURIComponent(cidMatch[1]);
        } catch {
          urlCustId = cidMatch[1];
        }
      }

      const totpMatch = text.match(/[?&]totp=(\d{6})(?:[&#]|$)/i);
      const qrTotp = totpMatch?.[1] ?? "";

      // Validación antifraude TOTP obligatoria para QR de pase
      if (serialMatch) {
        if (!qrTotp || !verifyTotpCode(serialMatch, qrTotp, Date.now(), 1)) {
          sfx.deny();
          stopCamera();
          toast.error("QR expirado o captura inválida", {
            description: "Pide al cliente abrir su tarjeta en vivo; el código rota cada 60 s.",
          });
          return;
        }
      }

      let found = allAvailableCustomers.find(
        (c) =>
          c.id === text ||
          (urlCustId && c.id === urlCustId) ||
          (serialMatch && passSerial(bizId, c.id).toLowerCase() === serialMatch.toLowerCase()),
      );

      // Si no estaba en caché local, validar pertenencia al comercio y consultar en vivo a Supabase
      if (!found && urlCustId) {
        try {
          if (
            serialMatch &&
            passSerial(bizId, urlCustId).toLowerCase() !== serialMatch.toLowerCase()
          ) {
            sfx.deny();
            stopCamera();
            toast.error("Pase de otro comercio", {
              description: "Este código QR no corresponde a tu negocio.",
            });
            return;
          }

          const { data: balRow } = await supabase
            .from("balances")
            .select("customer_id")
            .eq("biz_id", bizId)
            .eq("customer_id", urlCustId)
            .maybeSingle();

          if (balRow) {
            const { data } = await supabase
              .from("customers")
              .select("*")
              .eq("id", urlCustId)
              .maybeSingle();
            if (data) {
              found = data as Customer;
              setSupabaseCustomers((prev) =>
                prev.some((c) => c.id === found!.id) ? prev : [...prev, found!],
              );
            }
          }
        } catch {}
      }

      if (found) {
        if (
          serialMatch &&
          passSerial(bizId, found.id).toLowerCase() !== serialMatch.toLowerCase()
        ) {
          sfx.deny();
          stopCamera();
          toast.error("Pase de otro comercio", {
            description: "Este código QR no corresponde a tu negocio.",
          });
          return;
        }
        sfx.beep();
        setSelectedId(found.id);
        stopCamera();
        toast.success(`Cliente verificado: ${found.name}`);
      } else {
        sfx.deny();
        stopCamera();
        toast.error("QR no reconocido", {
          description: "No encontramos este pase registrado en tu comercio.",
        });
      }
    },
    [allAvailableCustomers, bizId, stopCamera],
  );

  const startCamera = async () => {
    setCameraError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Tu navegador no permite acceso a la cámara. Usa HTTPS o el buscador.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setScanning(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: "attemptBoth",
            });
            if (code?.data) {
              handleDecodedQr(code.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError("Permiso de cámara denegado o sin cámara disponible.");
      setCameraActive(false);
      setScanning(false);
    }
  };

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allAvailableCustomers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.replace(/\s/g, "").includes(q.replace(/\s/g, "")),
      )
      .slice(0, 5);
  }, [query, allAvailableCustomers]);

  const doubleToday = isDoubleStampDay(rules?.doubleStampDays, now ?? Date.now());
  const effectiveStampCount = stampQty === 1 && doubleToday ? 2 : stampQty;

  const onStamp = () => {
    if (!selected) return;
    const parsedTicket = Number(ticketInput.replace(/[^0-9.]/g, ""));
    const res = stamp(selected.id, "pos", {
      enforceCooldown: true,
      stampedBy: activeCashier || "Caja Principal",
      count: effectiveStampCount,
      autoDouble: stampQty === 1,
      ticketAmount: parsedTicket > 0 ? parsedTicket : undefined,
    });

    if (res.ok) {
      sfx.stamp();
      setImpactKey(Date.now());
      setStampQty(1);
      setTicketInput("");
      if (res.txnId) {
        setLastStampedTxn({
          id: res.txnId,
          at: Date.now(),
          customerName: selected.name,
          added: res.added,
        });
      }
      if (res.referralAwardedTo) {
        toast.success("¡Bono de referido acreditado!", {
          description: "El cliente que invitó a este usuario recibió su sello de recompensa.",
        });
      }
      if (res.unlockedMilestone && rules?.milestoneReward) {
        setTimeout(() => sfx.reward(), 180);
        toast.success("¡Premio intermedio desbloqueado!", {
          description: `${selected.name} alcanzó el sello ${rules.milestoneAt}: ${rules.milestoneReward}`,
        });
      }
      if (isComplete(res.balance.stamps, goal)) setTimeout(() => sfx.reward(), 240);

      const waUrl = getWhatsAppLoyaltyUrl({
        phone: selected.phone,
        customerName: selected.name,
        venue,
        stamps: res.balance.stamps,
        goal,
        reward,
        unitPlural,
      });

      toast.success(res.added > 1 ? `¡+${res.added} sellos registrados!` : "¡Sello registrado!", {
        description: `${selected.name} (${res.balance.stamps}/${goal} ${unitPlural}) • Por: ${activeCashier}`,
        action: {
          label: "📱 WhatsApp",
          onClick: () => window.open(waUrl, "_blank"),
        },
      });
    } else {
      sfx.deny();
      toast.error(res.reason === "cooldown" ? "Antifraude activo" : "Tarjeta completa", {
        description:
          res.reason === "cooldown"
            ? "Espera a que termine el temporizador."
            : "Canjea el premio primero.",
      });
    }
  };

  const handleUndoLastStamp = () => {
    if (!lastStampedTxn) return;
    const res = undoRecentStamp(lastStampedTxn.id, { stampedBy: activeCashier });
    if (res.ok) {
      sfx.deny();
      toast.info("Sello anulado (auditado)", {
        description: `Se revirtió -${res.removed} sello a ${lastStampedTxn.customerName}.`,
      });
      setLastStampedTxn(null);
    } else {
      toast.error("Ventana de anulación expirada", {
        description: "Solo se puede deshacer durante los primeros 60 segundos.",
      });
      setLastStampedTxn(null);
    }
  };

  const handleKioskCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = kioskName.trim();
    const cleanPhone = kioskPhone.trim().replace(/\s+/g, "");
    if (!cleanName || cleanPhone.length < 8) {
      toast.error("Ingresa nombre completo y teléfono válido (mín. 8 dígitos).");
      return;
    }

    setKioskSaving(true);
    try {
      const existing = await findCustomerByPhone(cleanPhone);
      if (existing) {
        await saveCustomerProfile(existing, bizId, {
          persistAsActiveProfile: false,
          skipBalanceReset: true,
        });
        setSupabaseCustomers((prev) =>
          prev.some((c) => c.id === existing.id) ? prev : [existing, ...prev],
        );
        setSelectedId(existing.id);
        setKioskOpen(false);
        setKioskName("");
        setKioskPhone("");
        toast.info(`Cliente existente encontrado: ${existing.name}`);
        return;
      }

      const newCust: Customer = {
        id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        phone: cleanPhone.startsWith("+") ? cleanPhone : `+52 ${cleanPhone}`,
        tier: computeCustomerTier({ stamps: 0, redeemed: 0 }),
      };
      await saveCustomerProfile(newCust, bizId, { persistAsActiveProfile: false });
      grantWelcomeStamps(newCust.id, bizId);
      setSupabaseCustomers((prev) => [newCust, ...prev]);
      setSelectedId(newCust.id);
      setKioskOpen(false);
      setKioskName("");
      setKioskPhone("");
      sfx.beep();
      toast.success(`Cliente registrado en caja: ${newCust.name}`);
    } finally {
      setKioskSaving(false);
    }
  };

  const handleCopyPairingLink = () => {
    const code = ensurePosPairingCode();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/pos?bizId=${encodeURIComponent(bizId)}&pair=${encodeURIComponent(code)}`
        : "";
    if (url && navigator.clipboard) {
      navigator.clipboard.writeText(url);
      toast.success("Enlace de Caja Aislada copiado", {
        description: `Ábrelo en la tablet del mostrador. Código: ${code} (sin acceso a /admin).`,
      });
    }
  };

  // Resumen del corte de turno (hoy por cajero)
  const shiftSummary = useMemo(() => {
    const startOfDay = new Date().setHours(0, 0, 0, 0);
    const todayTxns = (txns || []).filter((t) => t.at >= startOfDay);
    const byCashier = new Map<
      string,
      { stamps: number; redeems: number; voided: number; sales: number }
    >();
    todayTxns.forEach((t) => {
      const name = t.stampedBy || "Caja Principal";
      const cur = byCashier.get(name) ?? { stamps: 0, redeems: 0, voided: 0, sales: 0 };
      if (t.voided) {
        cur.voided += 1;
      } else if (t.kind === "stamp") {
        cur.stamps += t.count ?? 1;
        cur.sales += t.ticketAmount ?? 0;
      } else if (t.kind === "redeem") {
        cur.redeems += 1;
      }
      byCashier.set(name, cur);
    });
    return {
      totalStamps: todayTxns
        .filter((t) => t.kind === "stamp" && !t.voided)
        .reduce((a, t) => a + (t.count ?? 1), 0),
      totalRedeems: todayTxns.filter((t) => t.kind === "redeem" && !t.voided).length,
      totalSales: todayTxns.filter((t) => !t.voided).reduce((a, t) => a + (t.ticketAmount ?? 0), 0),
      rows: Array.from(byCashier.entries()),
    };
  }, [txns]);

  const onRedeem = () => {
    if (!selected) return;
    const res = redeemReward(selected.id, "pos", {
      stampedBy: activeCashier || "Caja Principal",
    });

    if (res.ok) {
      sfx.reward();
      fireRewardConfetti();
      toast.success("Premio entregado", {
        description: `${reward} · ${selected.name} • Por: ${activeCashier}`,
      });
    }
  };

  // Manejo del teclado PIN
  const activeStaffList = (rules?.staff || []).filter((s) => s.active !== false);

  const handlePinDigit = (digit: string) => {
    if (pinInput.length >= 4) return;
    const next = pinInput + digit;
    setPinInput(next);
    setPinError(false);

    if (next.length === 4) {
      const found = activeStaffList.find((s) => s.pin === next);

      if (found) {
        const cashierName = found.name;
        setActiveCashier(cashierName);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("stamply:pos_cashier", cashierName);
        }
        sfx.beep();
        setIsLocked(false);
        setPinInput("");
        toast.success(`Turno iniciado: ${cashierName}`);
      } else {
        sfx.deny();
        setPinError(true);
        setTimeout(() => {
          setPinInput("");
          setPinError(false);
        }, 600);
      }
    }
  };

  if (ready && !user && !isPairedDevice && !pairParam) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground font-mono text-sm">
        Redirigiendo a inicio de sesión...
      </div>
    );
  }

  const clock = now
    ? new Date(now).toLocaleTimeString("es-MX", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "--:--";

  return (
    <div className="min-h-screen">
      {/* Cabecera especializada de Terminal de Caja */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            {!isCashierOnly ? (
              <Link
                to="/admin"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-card hover:bg-accent text-xs font-semibold text-foreground transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                <span>Panel Admin</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-brand/30 bg-brand/10 text-[11px] font-mono font-semibold text-brand">
                <Lock className="size-3" /> Modo Cajero
              </span>
            )}
            <div className="h-4 w-px bg-hairline hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-brand/10 border border-brand/20 text-brand">
                <Icon className="size-3.5" />
              </span>
              <div>
                <span className="font-bold text-xs text-foreground block leading-tight">
                  {venue}
                </span>
                <span className="label-mono !text-[9.5px]">Terminal de Caja (POS)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!isCashierOnly && (
              <button
                type="button"
                onClick={handleCopyPairingLink}
                title="Copiar enlace de Caja Aislada para tablet del mostrador (sin acceso a Admin)"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline bg-card hover:bg-accent text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors"
              >
                <Copy className="size-3" />
                <span>Enlace Cajero</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShiftModalOpen(true)}
              title="Ver corte de turno del día"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline bg-card hover:bg-accent text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors"
            >
              <ClipboardList className="size-3.5" />
              <span className="hidden sm:inline">Corte</span>
            </button>
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-hairline bg-card text-[11px] font-mono text-muted-foreground">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{activeCashier}</span>
            </div>
            {(rules?.requirePinForPos || isCashierOnly) && (
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    sessionStorage.removeItem("stamply:pos_cashier");
                  }
                  setIsLocked(true);
                  setPinInput("");
                }}
                title="Bloquear terminal"
                className="size-8 rounded-lg border border-hairline bg-card hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <Lock className="size-3.5" />
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* MODAL DE BLOQUEO POR PIN ANTIFRAUDE */}
      {isLocked && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl border border-hairline bg-obsidian p-6 text-center shadow-2xl space-y-5">
            <div className="size-12 rounded-2xl bg-brand/10 border border-brand/20 text-brand mx-auto flex items-center justify-center">
              <Lock className="size-6" />
            </div>

            <div>
              <h2 className="text-xl font-black text-foreground">Terminal POS Bloqueada</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Ingresa tu PIN de 4 dígitos para autorizar el turno en {venue}.
              </p>
            </div>

            {/* Puntos de PIN */}
            <div className="flex justify-center gap-3 py-2">
              {[0, 1, 2, 3].map((idx) => {
                const filled = pinInput.length > idx;
                return (
                  <div
                    key={idx}
                    className={cn(
                      "size-4 rounded-full border-2 transition-all duration-150",
                      filled
                        ? pinError
                          ? "bg-rose-500 border-rose-500 scale-110"
                          : "bg-brand border-brand scale-110"
                        : "border-muted-foreground/30 bg-transparent",
                    )}
                  />
                );
              })}
            </div>

            {pinError && (
              <p className="text-xs text-rose-400 font-semibold animate-shake">
                PIN incorrecto. Intenta de nuevo.
              </p>
            )}

            {/* Teclado numérico táctil */}
            <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handlePinDigit(num)}
                  className="h-12 rounded-xl border border-hairline bg-graphite hover:bg-graphite-2 text-foreground font-bold text-lg active:scale-95 transition-all shadow-sm"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPinInput("")}
                className="h-12 rounded-xl border border-hairline bg-graphite/40 hover:bg-graphite text-muted-foreground text-xs font-mono"
              >
                C
              </button>
              <button
                type="button"
                onClick={() => handlePinDigit("0")}
                className="h-12 rounded-xl border border-hairline bg-graphite hover:bg-graphite-2 text-foreground font-bold text-lg active:scale-95 transition-all shadow-sm"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setPinInput((p) => p.slice(0, -1))}
                className="h-12 rounded-xl border border-hairline bg-graphite/40 hover:bg-graphite text-muted-foreground flex items-center justify-center active:scale-95 transition-all"
              >
                <Delete className="size-4" />
              </button>
            </div>

            <div className="pt-2 border-t border-hairline flex items-center justify-between text-[11px] text-muted-foreground font-mono">
              <span>
                {activeStaffList.length > 0
                  ? `${activeStaffList.length} cajero(s) autorizado(s)`
                  : "Configura tus cajeros en Reglas"}
              </span>
              <Link to="/admin/reglas" className="text-brand hover:underline">
                Administrar PINs
              </Link>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[440px] space-y-6 px-4 pb-16 pt-6">
        {/* Terminal device */}
        <section className="surface overflow-hidden rounded-[28px] p-2">
          <div className="overflow-hidden rounded-[22px] border border-hairline bg-obsidian">
            {/* Hardware status bar */}
            <div className="flex items-center gap-3 border-b border-hairline px-4 py-2.5 font-mono text-[10.5px] uppercase tracking-wider">
              <span className="text-foreground">POS-TERM #01</span>

              {/* Botón interactivo de cajero activo */}
              <button
                type="button"
                onClick={() => {
                  setIsLocked(true);
                  setPinInput("");
                }}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-brand/10 text-brand border border-brand/20 hover:bg-brand/20 transition-colors"
                title="Toca para cambiar cajero o bloquear turno"
              >
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold truncate max-w-[120px]">{activeCashier}</span>
                <Lock className="size-2.5 opacity-60 ml-0.5" />
              </button>

              <span className="ml-auto flex items-center gap-1 text-stamp">
                <Wifi className="size-3" /> Online
              </span>
              <span className="flex items-center gap-1 text-foreground">
                <BatteryFull className="size-3.5" /> 98%
              </span>
              <span className="num text-foreground">{clock}</span>
            </div>

            <div className="p-4">
              {/* Camera viewport */}
              <div className="surface-sunken relative aspect-[4/3] overflow-hidden rounded-xl hairline-grid">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover",
                    cameraActive ? "opacity-100" : "opacity-0 pointer-events-none",
                  )}
                />
                <canvas ref={canvasRef} className="hidden" />
                {[
                  "left-5 top-5 border-l-2 border-t-2",
                  "right-5 top-5 border-r-2 border-t-2",
                  "bottom-5 left-5 border-b-2 border-l-2",
                  "bottom-5 right-5 border-b-2 border-r-2",
                ].map((c) => (
                  <span
                    key={c}
                    className={cn("absolute z-10 size-8 rounded-[3px] border-brand", c)}
                  />
                ))}
                <span className="absolute left-1/2 top-1/2 z-10 size-3 -translate-x-1/2 -translate-y-1/2 border border-foreground/40" />
                {cameraActive && (
                  <span className="absolute inset-x-8 z-10 h-0.5 animate-laser rounded-full bg-stamp shadow-[0_0_12px_2px] shadow-stamp/60" />
                )}
                <div className="absolute inset-x-0 bottom-3 z-10 flex flex-col items-center gap-1.5 px-3">
                  {cameraError && (
                    <span className="rounded bg-destructive/90 px-2 py-0.5 text-[10px] font-mono text-white text-center">
                      {cameraError}
                    </span>
                  )}
                  <span className="label-mono rounded bg-background/85 px-2.5 py-1 backdrop-blur-sm">
                    {cameraActive ? (
                      <span className="text-stamp">Escaneando QR con cámara…</span>
                    ) : (
                      <>Cámara lista · Presiona Escáner</>
                    )}
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Nombre o últimos 4 dígitos"
                    aria-label="Buscar cliente"
                    className="h-11 w-full rounded-lg border border-hairline bg-graphite pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30"
                  />
                  {matches.length > 0 && (
                    <ul className="absolute inset-x-0 top-12 z-10 overflow-hidden rounded-lg border border-hairline bg-card shadow-lg">
                      {matches.map((c) => {
                        const cBal = balanceOf(c.id);
                        return (
                          <li key={c.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedId(c.id);
                                setQuery("");
                              }}
                              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-graphite"
                            >
                              <div className="min-w-0">
                                <div className="truncate font-medium">{c.name}</div>
                                <div className="num text-[11px] text-muted-foreground">
                                  {c.phone}
                                </div>
                              </div>
                              <span className="num shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-[11px] font-semibold text-brand">
                                {cBal.stamps}/{goal}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                <Button
                  type="button"
                  variant="hairline"
                  size="lg"
                  title="Alta rápida de cliente sin QR (Modo Kiosco)"
                  onClick={() => setKioskOpen(true)}
                  className="px-3"
                >
                  <UserPlus className="size-4" />
                  <span className="hidden sm:inline">Nuevo</span>
                </Button>
                <Button
                  variant={cameraActive ? "hairline" : "brand"}
                  size="lg"
                  onClick={() => (cameraActive ? stopCamera() : startCamera())}
                >
                  {cameraActive ? <CameraOff className="size-4" /> : <Camera className="size-4" />}
                  <span>{cameraActive ? "Detener" : "Escáner"}</span>
                </Button>
              </div>

              {/* Customer panel */}
              <div className="mt-4 min-h-[260px]">
                {selected && bal ? (
                  <div className="rounded-xl border border-hairline bg-graphite p-4 rim space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="label-mono">
                          {passSerial(bizId, selected.id)} · {selected.tier}
                        </span>
                        <div className="display mt-1 truncate text-2xl">{selected.name}</div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          Última visita {ago(bal.lastVisit, now)} · {bal.redeemed} premios
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="text-right">
                          <div className="num text-3xl font-semibold leading-none">
                            {bal.stamps}
                            <span className="text-base text-muted-foreground">/{goal}</span>
                          </div>
                          <span className="label-mono">{unitPlural}</span>
                        </div>
                        <button
                          type="button"
                          aria-label="Cerrar cliente"
                          onClick={() => setSelectedId(null)}
                          className="rounded p-1 text-muted-foreground hover:text-foreground"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2">
                      <StampGrid
                        goal={goal}
                        stamps={bal.stamps}
                        icon={resolveStampIcon(rules?.stampIconKey, Icon)}
                        milestoneAt={rules?.milestoneAt}
                        size="sm"
                        impactKey={impactKey}
                      />
                    </div>

                    <div className="grid gap-2 pt-2">
                      {doubleToday && !complete && (
                        <div className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 py-1 text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-300">
                          <Zap className="size-3.5" /> HOY ES DÍA DE DOBLE SELLO (2x)
                        </div>
                      )}

                      {/* Selector de cantidad por ticket (+1..+5) y monto opcional MXN */}
                      {!complete && (
                        <div className="grid grid-cols-[1fr_auto] items-center gap-2">
                          <div className="flex items-center gap-1 rounded-lg border border-hairline bg-obsidian p-1">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setStampQty(n)}
                                className={cn(
                                  "flex-1 rounded-md py-1 text-xs font-mono font-semibold transition-colors",
                                  stampQty === n
                                    ? "bg-brand text-brand-foreground"
                                    : "text-muted-foreground hover:text-foreground",
                                )}
                              >
                                +{n}
                              </button>
                            ))}
                          </div>
                          <div className="relative w-28">
                            <DollarSign className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            <input
                              type="number"
                              min={0}
                              inputMode="numeric"
                              value={ticketInput}
                              onChange={(e) => setTicketInput(e.target.value)}
                              placeholder="Ticket"
                              aria-label="Monto de ticket MXN opcional"
                              className="h-9 w-full rounded-lg border border-hairline bg-obsidian pl-6 pr-2 text-xs font-mono text-foreground outline-none focus:border-brand"
                            />
                          </div>
                        </div>
                      )}

                      <Button
                        variant="stamp"
                        size="xl"
                        className="h-16 text-xl"
                        onClick={onStamp}
                        disabled={complete || cd > 0}
                      >
                        {cd > 0 ? (
                          <span className="flex items-center gap-2 text-base">
                            <ShieldAlert className="!size-5" /> Antifraude ·{" "}
                            <span className="num">{Math.ceil(cd / 1000)}s</span>
                          </span>
                        ) : effectiveStampCount > 1 ? (
                          <>
                            <Plus className="!size-6" strokeWidth={3} /> {effectiveStampCount}{" "}
                            SELLOS
                            {stampQty === 1 && doubleToday ? " (2x)" : ""}
                          </>
                        ) : (
                          <>
                            <Plus className="!size-6" strokeWidth={3} /> 1 SELLO
                          </>
                        )}
                      </Button>

                      {/* Deshacer último sello (ventana auditada 60 s) */}
                      {lastStampedTxn && now && now - lastStampedTxn.at <= UNDO_WINDOW_MS && (
                        <button
                          type="button"
                          onClick={handleUndoLastStamp}
                          className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 py-1.5 text-[11px] font-mono font-semibold text-rose-500 hover:bg-rose-500/20 transition-colors"
                        >
                          <RotateCcw className="size-3" />
                          <span>
                            Deshacer último sello (+{lastStampedTxn.added}) ·{" "}
                            {Math.max(
                              1,
                              Math.ceil((UNDO_WINDOW_MS - (now - lastStampedTxn.at)) / 1000),
                            )}
                            s
                          </span>
                        </button>
                      )}

                      {cd > 0 && (
                        <div className="h-1 overflow-hidden rounded-full bg-obsidian">
                          <div
                            className="h-full bg-stamp transition-[width] duration-200"
                            style={{ width: `${(cd / STAMP_COOLDOWN_MS) * 100}%` }}
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="redeem"
                          size="default"
                          onClick={onRedeem}
                          disabled={!complete}
                        >
                          <Gift className="!size-4" /> Canjear Premio
                        </Button>

                        <button
                          type="button"
                          onClick={() => {
                            const waUrl = getWhatsAppLoyaltyUrl({
                              phone: selected.phone,
                              customerName: selected.name,
                              venue,
                              stamps: bal.stamps,
                              goal,
                              reward,
                              unitPlural,
                            });
                            window.open(waUrl, "_blank");
                          }}
                          className="flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-semibold text-xs transition-colors"
                        >
                          <MessageCircle className="size-3.5" />
                          <span>WhatsApp</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : allAvailableCustomers.length > 0 ? (
                  <div className="rounded-xl border border-hairline bg-card p-3 space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="label-mono">
                        Clientes registrados ({allAvailableCustomers.length})
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        Toca para sellar
                      </span>
                    </div>
                    <div className="max-h-[210px] overflow-y-auto divide-y divide-hairline">
                      {allAvailableCustomers.slice(0, 8).map((c) => {
                        const cBal = balanceOf(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedId(c.id)}
                            className="flex w-full items-center justify-between gap-2 px-2 py-2.5 text-left hover:bg-graphite rounded-lg transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-foreground">
                                {c.name}
                              </div>
                              <div className="num text-[11px] text-muted-foreground">{c.phone}</div>
                            </div>
                            <span className="num shrink-0 rounded-full bg-brand/15 px-2.5 py-1 text-xs font-semibold text-brand">
                              {cBal.stamps}/{goal} sellos
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="grid h-[260px] place-items-center rounded-xl border border-dashed border-hairline text-center px-4">
                    <div>
                      <ScanLine className="mx-auto size-6 text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">
                        Apunta al QR del cliente o búscalo por nombre o últimos 4 dígitos.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Shift history */}
        <section>
          <div className="flex items-end justify-between border-b border-hairline pb-3">
            <div>
              <span className="label-mono">Turno en curso · {venue}</span>
              <h2 className="display mt-1 text-3xl">Historial en vivo</h2>
            </div>
            <span className="num text-sm text-muted-foreground">{(txns || []).length} tx</span>
          </div>
          <ol className="divide-y divide-hairline">
            {(txns || []).slice(0, 14).map((t) => {
              const c =
                allAvailableCustomers.find((x) => x.id === t.customerId) ??
                customerById(t.customerId);
              return (
                <li key={t.id} className="flex items-center gap-4 py-3">
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-md",
                      t.kind === "redeem"
                        ? "bg-gold text-gold-foreground"
                        : "bg-graphite-2 text-stamp",
                    )}
                  >
                    {t.kind === "redeem" ? (
                      <Gift className="size-4" />
                    ) : (
                      <Plus className="size-4" strokeWidth={3} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className={cn(
                        "truncate text-sm font-medium",
                        t.voided && "line-through opacity-50",
                      )}
                    >
                      {c?.name}
                    </div>
                    <div className="label-mono flex items-center gap-1.5">
                      <span>
                        {t.voided
                          ? "Anulado"
                          : t.kind === "redeem"
                            ? `Canje · ${reward}`
                            : `+${t.count ?? 1} ${unit}`}
                      </span>
                      {t.ticketAmount && !t.voided && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-500">${t.ticketAmount}</span>
                        </>
                      )}
                      <span>•</span>
                      <span className="text-muted-foreground">
                        {t.stampedBy ? `Por: ${t.stampedBy}` : t.source}
                      </span>
                    </div>
                  </div>
                  <span className="num text-xs text-muted-foreground">{ago(t.at, now)}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </main>

      {/* MODAL ALTA RÁPIDA DE CLIENTE EN CAJA (MODO KIOSCO) */}
      {kioskOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl border border-hairline bg-card p-6 space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setKioskOpen(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <div>
              <span className="label-mono text-brand">Modo Kiosco · sin QR</span>
              <h3 className="text-lg font-bold text-foreground mt-1">Registrar cliente en caja</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Inscríbelo en 5 segundos con su nombre y teléfono para sellarle de inmediato.
              </p>
            </div>
            <form onSubmit={handleKioskCreateCustomer} className="space-y-3">
              <div className="space-y-1">
                <label className="label-mono">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={kioskName}
                  onChange={(e) => setKioskName(e.target.value)}
                  placeholder="Ej. Ana López"
                  className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-sm outline-none focus:border-brand"
                />
              </div>
              <div className="space-y-1">
                <label className="label-mono">WhatsApp / Teléfono</label>
                <input
                  type="tel"
                  required
                  value={kioskPhone}
                  onChange={(e) => setKioskPhone(e.target.value)}
                  placeholder="Ej. 81 1234 5678"
                  className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-sm outline-none focus:border-brand"
                />
              </div>
              <Button type="submit" variant="brand" disabled={kioskSaving} className="w-full h-11">
                {kioskSaving ? "Registrando..." : "Crear pase y seleccionar"}
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CORTE DE TURNO DEL DÍA */}
      {shiftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl border border-hairline bg-card p-6 space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShiftModalOpen(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <div>
              <span className="label-mono text-brand">Auditoría diaria · {venue}</span>
              <h3 className="text-lg font-bold text-foreground mt-1">Corte de turno de hoy</h3>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-hairline bg-obsidian p-3">
                <div className="num text-2xl font-bold text-foreground">
                  {shiftSummary.totalStamps}
                </div>
                <div className="label-mono !text-[9.5px] mt-1">Sellos</div>
              </div>
              <div className="rounded-xl border border-hairline bg-obsidian p-3">
                <div className="num text-2xl font-bold text-gold">{shiftSummary.totalRedeems}</div>
                <div className="label-mono !text-[9.5px] mt-1">Canjes</div>
              </div>
              <div className="rounded-xl border border-hairline bg-obsidian p-3">
                <div className="num text-2xl font-bold text-emerald-500">
                  ${shiftSummary.totalSales.toLocaleString("es-MX")}
                </div>
                <div className="label-mono !text-[9.5px] mt-1">Tickets</div>
              </div>
            </div>
            {shiftSummary.rows.length > 0 ? (
              <div className="rounded-xl border border-hairline divide-y divide-hairline">
                {shiftSummary.rows.map(([cashier, stats]) => (
                  <div
                    key={cashier}
                    className="flex items-center justify-between px-3 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-foreground">{cashier}</span>
                    <span className="num text-muted-foreground">
                      {stats.stamps} sellos · {stats.redeems} canjes
                      {stats.voided > 0 ? ` · ${stats.voided} anul.` : ""}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-center text-muted-foreground py-3">
                Aún no hay movimientos registrados hoy.
              </p>
            )}
            <Button variant="hairline" className="w-full" onClick={() => setShiftModalOpen(false)}>
              Cerrar corte
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
