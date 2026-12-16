import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Coffee,
  CreditCard,
  Dumbbell,
  Flower2,
  Gift,
  Lock,
  Mail,
  MapPin,
  PawPrint,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  User,
  UtensilsCrossed,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { LegalFooter } from "@/components/volum/CookieConsent";
import { StampGrid } from "@/components/volum/StampGrid";
import { Wordmark } from "@/components/volum/Logo";
import { STAMP_GOAL_OPTIONS, type StampGoal } from "@/lib/businesses";
import { useVolum } from "@/lib/store";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Iniciar Sesión o Registrar Negocio — Volum Stamply" },
      {
        name: "description",
        content: "Accede al panel de control de tu negocio o regístralo con nuestro test de configuración en 60 segundos.",
      },
    ],
  }),
  component: LoginPage,
});

const CATEGORIES = [
  {
    id: "coffee",
    label: "Cafetería & Panadería",
    icon: Coffee,
    desc: "Bebidas de especialidad, postres y panadería diaria",
    unit: "Consumo",
    unitPlural: "Consumos",
    suggestedUnits: ["Consumo", "Café", "Visita"],
    suggestedRewards: ["1 Café de la Casa Gratis", "1 Cappuccino de cortesía", "1 Postre artesanal"],
    recommendedGoal: 8 as StampGoal,
  },
  {
    id: "restaurant",
    label: "Restaurante / Taquería",
    icon: UtensilsCrossed,
    desc: "Comida casual, taquerías, gastrobares y cenas",
    unit: "Visita",
    unitPlural: "Visitas",
    suggestedUnits: ["Visita", "Consumo en mesa", "Orden"],
    suggestedRewards: ["1 Entrada o Postre Gratis", "1 Orden de Tacos al Pastor", "$150 de descuento"],
    recommendedGoal: 6 as StampGoal,
  },
  {
    id: "barber",
    label: "Barbería & Estilo",
    icon: Scissors,
    desc: "Cortes de cabello, afeitados y servicios de barbería",
    unit: "Corte",
    unitPlural: "Cortes",
    suggestedUnits: ["Corte", "Servicio", "Visita"],
    suggestedRewards: ["1 Afeitado con Toalla Caliente", "1 Corte de cabello gratis", "1 Producto de peinado"],
    recommendedGoal: 6 as StampGoal,
  },
  {
    id: "vet",
    label: "Veterinaria & Pet Care",
    icon: PawPrint,
    desc: "Estéticas caninas, baños, consultas y pet shops",
    unit: "Baño",
    unitPlural: "Baños",
    suggestedUnits: ["Baño", "Servicio", "Consulta"],
    suggestedRewards: ["1 Spa Canino & Desparasitación", "1 Corte de uñas y cepillado", "1 Juguete premium"],
    recommendedGoal: 6 as StampGoal,
  },
  {
    id: "gym",
    label: "Fitness & Gimnasio",
    icon: Dumbbell,
    desc: "Estudios de entrenamiento, yoga, pilates y crossfit",
    unit: "Clase",
    unitPlural: "Clases",
    suggestedUnits: ["Clase", "Sesión", "Entrenamiento"],
    suggestedRewards: ["1 Shake de Proteína Pro", "1 Clase grupal gratis", "1 Toalla deportiva oficial"],
    recommendedGoal: 10 as StampGoal,
  },
  {
    id: "spa",
    label: "Spa & Bienestar",
    icon: Flower2,
    desc: "Tratamientos faciales, masajes y relajación",
    unit: "Sesión",
    unitPlural: "Sesiones",
    suggestedUnits: ["Sesión", "Tratamiento", "Cita"],
    suggestedRewards: ["1 Masaje facial de 30 min", "1 Hidratación de cortesía", "1 Aromaterapia express"],
    recommendedGoal: 5 as StampGoal,
  },
  {
    id: "retail",
    label: "Boutique & Retail",
    icon: ShoppingBag,
    desc: "Ropa, accesorios y productos de consumo físico",
    unit: "Compra",
    unitPlural: "Compras",
    suggestedUnits: ["Compra", "Ticket", "Visita"],
    suggestedRewards: ["Cupón de $300 MXN en tienda", "1 Accesorio de regalo", "15% en tu siguiente compra"],
    recommendedGoal: 8 as StampGoal,
  },
];

type FlowView = "login" | "reg_account" | "test_quiz" | "test_summary" | "verify_email";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const { user, login, loginWithGoogle, resendVerification, resetPassword, registerMerchant } = useVolum();

  const [view, setView] = useState<FlowView>("login");

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  // Registro: Paso 1 (Credenciales de cuenta de propietario)
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Mini Test: Pasos interactivos (0 a 4)
  const [quizStep, setQuizStep] = useState(0);
  const [venue, setVenue] = useState("");
  const [city, setCity] = useState("Monterrey, N.L.");
  const [selectedCat, setSelectedCat] = useState(CATEGORIES[0]);
  const [unit, setUnit] = useState(CATEGORIES[0].unit);
  const [unitPlural, setUnitPlural] = useState(CATEGORIES[0].unitPlural);
  const [goal, setGoal] = useState<StampGoal>(8);
  const [reward, setReward] = useState(CATEGORIES[0].suggestedRewards[0]);
  const [placeId, setPlaceId] = useState("");

  // Si ya tiene sesión activa, va directo al dashboard
  useEffect(() => {
    if (user) {
      navigate({ to: "/admin" });
    }
  }, [user, navigate]);

  // Cooldown visual de 60s para reenviar verificación
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // Manejador de Login Directo -> Dashboard
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await login(email.trim(), password.trim());
      if (res.ok) {
        toast.success("¡Bienvenido! Entrando a tu dashboard...");
        navigate({ to: "/admin" });
      } else if (res.needsVerification) {
        setPendingVerifyEmail(email.trim());
        setView("verify_email");
        setErrorMsg(res.error || null);
      } else {
        setErrorMsg(res.error || "No fue posible iniciar sesión");
      }
    } catch {
      setErrorMsg("Error de conexión");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await loginWithGoogle();
    if (!res.ok) {
      setErrorMsg(res.error || "No se pudo conectar con Google");
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setErrorMsg("Escribe primero tu correo electrónico para enviarte el enlace de recuperación.");
      return;
    }
    setLoading(true);
    const res = await resetPassword(email.trim());
    setLoading(false);
    if (res.ok) {
      toast.success("Enlace enviado", { description: "Revisa tu correo para restablecer tu contraseña." });
    } else {
      setErrorMsg(res.error || "No se pudo enviar el correo de recuperación.");
    }
  };

  const handleResendEmail = async () => {
    if (resendCooldown > 0 || !pendingVerifyEmail) return;
    const res = await resendVerification(pendingVerifyEmail);
    if (res.ok) {
      setResendCooldown(60);
      toast.success("Correo reenviado", { description: `Revisa tu bandeja en ${pendingVerifyEmail}` });
    } else {
      toast.error(res.error || "No se pudo reenviar el correo");
    }
  };

  // Paso 1 de Registro: Validar cuenta y pasar al Mini Test
  const handleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim()) {
      setErrorMsg("Por favor completa tu nombre y correo");
      return;
    }
    if (regPassword.trim().length < 6) {
      setErrorMsg("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg("Debes aceptar los Términos de Uso y el Aviso de Privacidad para continuar.");
      return;
    }
    setErrorMsg(null);
    setView("test_quiz");
    setQuizStep(0);
  };

  // Al seleccionar categoría en el test, actualizar sugerencias inteligentes
  const handleSelectCategory = (cat: (typeof CATEGORIES)[0]) => {
    setSelectedCat(cat);
    setUnit(cat.unit);
    setUnitPlural(cat.unitPlural);
    setReward(cat.suggestedRewards[0]);
    setGoal(cat.recommendedGoal);
  };

  // Finalizar el mini test y mostrar resumen con confeti
  const handleFinishQuiz = () => {
    if (!venue.trim()) {
      toast.error("Por favor asigna un nombre a tu negocio");
      setQuizStep(0);
      return;
    }
    setView("test_summary");
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
  };

  // Confirmar y persistir registro -> Dashboard directo
  const handleActivateBusiness = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await registerMerchant({
        email: regEmail.trim(),
        password: regPassword.trim() || "password123",
        name: regName.trim(),
        venue: venue.trim(),
        category: selectedCat.label,
        city: city.trim() || "México",
        unit,
        unitPlural,
        reward,
        goal,
        placeId: placeId.trim() || undefined,
      });

      if (res.ok) {
        if (res.needsVerification) {
          setPendingVerifyEmail(regEmail.trim());
          setResendCooldown(60);
          setView("verify_email");
          toast.success("¡Cuenta creada! Revisa tu correo para verificarla.");
        } else {
          toast.success("¡Tu negocio ha sido configurado! Bienvenido a tu dashboard.");
          navigate({ to: "/admin" });
        }
      } else {
        setErrorMsg(res.error || "Error al activar el negocio");
      }
    } catch {
      setErrorMsg("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-4 md:p-8 selection:bg-brand/30 selection:text-brand-foreground">
      {/* Top Bar */}
      <header className="flex items-center justify-between max-w-5xl mx-auto w-full py-4 border-b border-hairline">
        <Link to="/" className="flex items-center gap-2">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground">
          <span className="inline-flex size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="hidden sm:inline">Acceso Comercios · Sistema Activo</span>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto w-full my-6 md:my-10">
        {/* ========================================================
            VISTA 1: INICIAR SESIÓN (Directo al Dashboard)
        ======================================================== */}
        {view === "login" && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-graphite border border-hairline text-xs font-mono text-muted-foreground">
                <ShieldCheck className="size-3.5 text-brand" />
                <span>Panel de Propietario</span>
              </div>
              <h1 className="text-2xl md:text-4xl font-semibold tracking-tight text-foreground">
                Inicia sesión en tu Negocio
              </h1>
              <p className="text-sm md:text-base text-muted-foreground max-w-lg mx-auto">
                Accede a tu panel para ver tus métricas, escanear con la terminal POS, controlar sellos y descargar tu kit de mostrador.
              </p>
            </div>

            {/* Login Card */}
            <div className="max-w-md mx-auto rounded-2xl bg-card border border-hairline p-6 md:p-8 backdrop-blur-2xl shadow-xl">
              {errorMsg && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full h-11 px-4 rounded-xl border border-hairline bg-obsidian hover:bg-graphite text-sm font-semibold text-foreground transition-all flex items-center justify-center gap-2.5 shadow-sm"
                >
                  <GoogleIcon />
                  <span>Continuar con Google</span>
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-hairline" />
                  <span className="mx-3 shrink text-[10px] font-mono uppercase text-muted-foreground">
                    o con tu correo
                  </span>
                  <div className="flex-grow border-t border-hairline" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                    <Mail className="size-3.5" />
                    <span>Correo de Propietario</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ej. juan@cafetueste.com"
                    className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                      <Lock className="size-3.5" />
                      <span>Contraseña</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-[11px] font-medium text-brand hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-all"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-all rounded-xl mt-2 flex items-center justify-center gap-2"
                >
                  {loading ? "Accediendo..." : "Entrar a mi Dashboard"}
                  <ArrowRight className="size-4" />
                </Button>

                <div className="pt-4 border-t border-hairline text-center space-y-2">
                  <p className="text-xs text-muted-foreground">¿Eres un negocio nuevo y aún no tienes cuenta?</p>
                  <button
                    type="button"
                    onClick={() => {
                      setView("reg_account");
                      setErrorMsg(null);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl border border-hairline bg-graphite hover:bg-graphite-2 text-xs font-semibold text-foreground transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles className="size-3.5 text-brand" />
                    <span>Registrar mi negocio y hacer el Test de Configuración</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================
            VISTA 2: REGISTRO - PASO 1 (CREAR CUENTA)
        ======================================================== */}
        {view === "reg_account" && (
          <div className="max-w-md mx-auto space-y-6 animate-in fade-in duration-300">
            <button
              type="button"
              onClick={() => {
                setView("login");
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>Volver al inicio de sesión</span>
            </button>

            <div className="space-y-1">
              <span className="label-mono text-brand">Paso 1 de 2 · Tu cuenta de acceso</span>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">Crea tu cuenta de propietario</h2>
              <p className="text-xs text-muted-foreground">
                Con estos datos accederás a tu panel. En el siguiente paso configuraremos tu negocio mediante un mini test interactivo.
              </p>
            </div>

            <div className="rounded-2xl bg-card border border-hairline p-6 backdrop-blur-2xl shadow-xl">
              {errorMsg && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleAccountSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                    <User className="size-3.5" />
                    <span>Tu Nombre (Propietario / Gerente)</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="ej. Juanito Pérez"
                    className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:border-brand transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                    <Mail className="size-3.5" />
                    <span>Correo electrónico de tu negocio</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="ej. juan@cafetueste.com"
                    className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:border-brand transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                    <Lock className="size-3.5" />
                    <span>Contraseña</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:border-brand transition-all"
                  />
                </div>

                <label className="flex items-start gap-2.5 pt-1 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 size-4 accent-brand rounded border-hairline shrink-0"
                  />
                  <span className="leading-relaxed">
                    He leído y acepto los{" "}
                    <Link to="/terminos" className="underline text-foreground hover:text-brand">
                      Términos y Condiciones de Uso
                    </Link>{" "}
                    y el{" "}
                    <Link to="/privacidad" className="underline text-foreground hover:text-brand">
                      Aviso de Privacidad
                    </Link>
                    .
                  </span>
                </label>

                <Button
                  type="submit"
                  className="w-full h-11 bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-all rounded-xl mt-3 flex items-center justify-center gap-2"
                >
                  <span>Continuar al Test de Configuración</span>
                  <ArrowRight className="size-4" />
                </Button>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================
            VISTA 3: MINI TEST INTERACTIVO PARA PERFILAR EL NEGOCIO
        ======================================================== */}
        {view === "test_quiz" && (
          <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-300">
            {/* Stepper Header */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (quizStep > 0) setQuizStep((s) => s - 1);
                  else setView("reg_account");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                <span>{quizStep > 0 ? "Pregunta anterior" : "Regresar a mis datos"}</span>
              </button>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-muted-foreground">
                  Pregunta {quizStep + 1} de 5
                </span>
                <div className="flex gap-1">
                  {[0, 1, 2, 3, 4].map((stepIdx) => (
                    <span
                      key={stepIdx}
                      className={cn(
                        "h-1.5 rounded-full transition-all",
                        stepIdx === quizStep
                          ? "w-6 bg-brand"
                          : stepIdx < quizStep
                            ? "w-2.5 bg-emerald-500"
                            : "w-2.5 bg-graphite-2"
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* PREGUNTA 1: Nombre del negocio y Ciudad */}
            {quizStep === 0 && (
              <div className="rounded-2xl bg-card border border-hairline p-6 md:p-8 backdrop-blur-2xl space-y-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand/10 border border-brand/20 text-brand text-[11px] font-mono">
                    <Store className="size-3.5" />
                    <span>Pregunta 1 · Identidad del Comercio</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-semibold text-foreground">
                    ¿Cómo se llama tu establecimiento y dónde está ubicado?
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Este nombre aparecerá en el encabezado de las tarjetas PWA y en los carteles de tu mostrador.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-muted-foreground">Nombre Comercial del Negocio</label>
                    <input
                      type="text"
                      autoFocus
                      required
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="ej. Tueste Norte, Barbería Don Carlos, Huella Pet Spa..."
                      className="w-full h-12 px-4 rounded-xl bg-obsidian border border-hairline text-foreground text-base focus:outline-none focus:border-brand transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                      <MapPin className="size-3" />
                      <span>Ciudad / Estado</span>
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="ej. Monterrey, N.L. · CDMX · Guadalajara"
                      className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm focus:outline-none focus:border-brand transition-all"
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  disabled={!venue.trim()}
                  onClick={() => setQuizStep(1)}
                  className="w-full h-11 bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-all rounded-xl flex items-center justify-center gap-2"
                >
                  <span>Siguiente: Giro del Negocio</span>
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            )}

            {/* PREGUNTA 2: Giro / Industria */}
            {quizStep === 1 && (
              <div className="rounded-2xl bg-card border border-hairline p-6 md:p-8 backdrop-blur-2xl space-y-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand/10 border border-brand/20 text-brand text-[11px] font-mono">
                    <Sparkles className="size-3.5" />
                    <span>Pregunta 2 · Giro y Estilo</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-semibold text-foreground">
                    ¿Cuál es el giro o tipo de tu negocio?
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Adaptaremos automáticamente los sellos, unidades de consumo y premios recomendados para tu industria.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CATEGORIES.map((cat) => {
                    const CatIcon = cat.icon;
                    const isSelected = selectedCat.id === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectCategory(cat)}
                        className={cn(
                          "flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all group",
                          isSelected
                            ? "bg-brand/10 border-brand text-foreground shadow-md ring-1 ring-brand"
                            : "bg-white/[0.02] border-hairline text-muted-foreground hover:bg-graphite hover:text-foreground"
                        )}
                      >
                        <div
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-lg border",
                            isSelected
                              ? "bg-brand text-brand-foreground border-brand"
                              : "bg-white/[0.04] border-hairline text-muted-foreground group-hover:text-foreground"
                          )}
                        >
                          <CatIcon className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-foreground">{cat.label}</div>
                          <div className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">{cat.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <Button
                  type="button"
                  onClick={() => setQuizStep(2)}
                  className="w-full h-11 bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-all rounded-xl flex items-center justify-center gap-2"
                >
                  <span>Siguiente: ¿Cómo gana sellos tu cliente?</span>
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            )}

            {/* PREGUNTA 3: Unidad de fidelización */}
            {quizStep === 2 && (
              <div className="rounded-2xl bg-card border border-hairline p-6 md:p-8 backdrop-blur-2xl space-y-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand/10 border border-brand/20 text-brand text-[11px] font-mono">
                    <CreditCard className="size-3.5" />
                    <span>Pregunta 3 · Acción para Sellar</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-semibold text-foreground">
                    ¿Qué cuenta como 1 sello en tu tarjeta?
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Define la unidad con la que el cajero sellará el pase del cliente (ej. 1 café, 1 visita, 1 corte, 1 compra).
                  </p>
                </div>

                {/* Sugerencias rápidas por categoría */}
                <div className="space-y-2">
                  <span className="text-xs font-mono text-muted-foreground">Sugerencias para {selectedCat.label}:</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedCat.suggestedUnits.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => {
                          setUnit(sug);
                          setUnitPlural(`${sug}s`);
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                          unit === sug
                            ? "bg-brand/15 border-brand text-foreground font-semibold"
                            : "bg-white/[0.03] border-hairline text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-muted-foreground">Singular (ej. 1 Sello / 1 ...)</label>
                    <input
                      type="text"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="ej. Consumo"
                      className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-muted-foreground">Plural (ej. 5 ...)</label>
                    <input
                      type="text"
                      value={unitPlural}
                      onChange={(e) => setUnitPlural(e.target.value)}
                      placeholder="ej. Consumos"
                      className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  disabled={!unit.trim()}
                  onClick={() => setQuizStep(3)}
                  className="w-full h-11 bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-all rounded-xl flex items-center justify-center gap-2"
                >
                  <span>Siguiente: Meta de Sellos</span>
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            )}

            {/* PREGUNTA 4: Meta de sellos */}
            {quizStep === 3 && (
              <div className="rounded-2xl bg-card border border-hairline p-6 md:p-8 backdrop-blur-2xl space-y-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand/10 border border-brand/20 text-brand text-[11px] font-mono">
                    <Sparkles className="size-3.5" />
                    <span>Pregunta 4 · Gamificación y Margen</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-semibold text-foreground">
                    ¿Cuántos sellos debe juntar para ganar su premio?
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Elige el balance adecuado para premiar a tu cliente recurrente manteniendo un retorno de inversión saludable.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { count: 5 as StampGoal, title: "5 Sellos", sub: "Fidelización rápida", desc: "Compras de ticket medio o clientes esporádicos" },
                    { count: 6 as StampGoal, title: "6 Sellos", sub: "Balance ideal para servicios", desc: "Cortes de cabello, estéticas, citas veterinarias" },
                    { count: 8 as StampGoal, title: "8 Sellos", sub: "Estándar de Oro", desc: "La fórmula más probada en cafeterías y restaurantes" },
                    { count: 10 as StampGoal, title: "10 Sellos", sub: "Alta frecuencia diaria", desc: "Gimnasios, oficinas o productos diarios de bajo costo" },
                  ].map((opt) => (
                    <button
                      key={opt.count}
                      type="button"
                      onClick={() => setGoal(opt.count)}
                      className={cn(
                        "p-4 rounded-xl border text-left transition-all",
                        goal === opt.count
                          ? "bg-brand/10 border-brand text-foreground ring-1 ring-brand"
                          : "bg-white/[0.02] border-hairline text-muted-foreground hover:bg-graphite"
                      )}
                    >
                      <div className="text-2xl font-bold font-mono text-foreground">{opt.title}</div>
                      <div className="text-xs font-semibold text-brand mt-1">{opt.sub}</div>
                      <div className="text-[11px] text-muted-foreground mt-1 leading-snug">{opt.desc}</div>
                    </button>
                  ))}
                </div>

                <Button
                  type="button"
                  onClick={() => setQuizStep(4)}
                  className="w-full h-11 bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-all rounded-xl flex items-center justify-center gap-2"
                >
                  <span>Siguiente: El Premio Irresistible</span>
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            )}

            {/* PREGUNTA 5: Recompensa & Google Maps */}
            {quizStep === 4 && (
              <div className="rounded-2xl bg-card border border-hairline p-6 md:p-8 backdrop-blur-2xl space-y-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand/10 border border-brand/20 text-brand text-[11px] font-mono">
                    <Gift className="size-3.5" />
                    <span>Pregunta 5 · El Premio & Reseñas de Google</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-semibold text-foreground">
                    ¿Cuál será la recompensa al completar su tarjeta?
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Un premio claro y atractivo es la clave para que tus clientes guarden tu tarjeta en su pantalla de inicio.
                  </p>
                </div>

                {/* Sugerencias de premios 1 clic */}
                <div className="space-y-2">
                  <span className="text-xs font-mono text-muted-foreground">Ideas recomendadas para tu giro:</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedCat.suggestedRewards.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => setReward(sug)}
                        className={cn(
                          "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all text-left",
                          reward === sug
                            ? "bg-brand/20 border-brand text-foreground font-semibold"
                            : "bg-white/[0.03] border-hairline text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground">Nombre del Premio</label>
                  <input
                    type="text"
                    required
                    value={reward}
                    onChange={(e) => setReward(e.target.value)}
                    placeholder="ej. 1 Café americano o postre gratis"
                    className="w-full h-11 px-3.5 rounded-xl bg-obsidian border border-hairline text-foreground text-sm focus:outline-none focus:border-brand"
                  />
                </div>

                {/* Google Maps Booster */}
                <div className="p-3.5 rounded-xl bg-graphite/60 border border-hairline space-y-2">
                  <div className="flex items-center gap-2">
                    <Star className="size-4 text-amber-400 fill-amber-400" />
                    <span className="text-xs font-semibold text-foreground">Acelerador de Reseñas de Google Maps</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Al canjear este premio, Volum Stamply abrirá la ventana para que tu cliente te deje 5 estrellas en su momento de mayor felicidad.
                  </p>
                  <input
                    type="text"
                    value={placeId}
                    onChange={(e) => setPlaceId(e.target.value)}
                    placeholder="Google Maps Place ID (opcional, ej. ChIJ...)"
                    className="w-full h-9 px-3 rounded-lg bg-obsidian border border-hairline text-foreground text-xs placeholder:text-muted-foreground/30 focus:outline-none"
                  />
                </div>

                <Button
                  type="button"
                  disabled={!reward.trim()}
                  onClick={handleFinishQuiz}
                  className="w-full h-11 bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-all rounded-xl flex items-center justify-center gap-2 shadow-lg"
                >
                  <CheckCircle2 className="size-4" />
                  <span>Finalizar Test y Ver Mi Tarjeta Configurada</span>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            VISTA 4: RESUMEN DEL TEST & ACTIVACIÓN DIRECTA AL DASHBOARD
        ======================================================== */}
        {view === "test_summary" && (
          <div className="max-w-xl mx-auto space-y-6 animate-in zoom-in-95 duration-300">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
                <Check className="size-3.5" />
                <span>¡Test completado con éxito!</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-semibold text-foreground">
                Tu programa de lealtad está listo
              </h2>
              <p className="text-xs text-muted-foreground">
                Así se verá la tarjeta digital troquelada que tus clientes llevarán en su teléfono:
              </p>
            </div>

            {/* Live Interactive Card Preview */}
            <div className="pass max-w-sm mx-auto rounded-3xl p-6 border border-hairline bg-card shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-xl bg-brand text-brand-foreground shadow-sm">
                    <selectedCat.icon className="size-4" />
                  </span>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{selectedCat.label}</div>
                    <div className="text-base font-bold text-foreground line-clamp-1">{venue}</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-graphite text-muted-foreground border border-hairline">
                  PWA Pass
                </span>
              </div>

              {/* Grid de sellos troquelados */}
              <div className="my-5 p-3 rounded-2xl bg-background/70 border border-hairline">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-[10px] font-mono text-muted-foreground">Progreso de ejemplo</span>
                  <span className="text-xs font-mono font-bold text-brand">3 / {goal} sellos</span>
                </div>
                <StampGrid goal={goal} stamps={3} icon={selectedCat.icon} size="sm" />
              </div>

              {/* Reward Callout */}
              <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">Premio al completar:</span>
                  <div className="font-semibold text-foreground line-clamp-1">{reward}</div>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
                  {goal} {unitPlural}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono text-center">
                {errorMsg}
              </div>
            )}

            {/* Botón de Activación y Paso directo al Dashboard */}
            <div className="space-y-3">
              <Button
                type="button"
                disabled={loading}
                onClick={handleActivateBusiness}
                className="w-full h-12 bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-all rounded-xl flex items-center justify-center gap-2 shadow-xl text-sm"
              >
                {loading ? "Generando tu panel..." : "¡Activar mi Negocio y Entrar al Dashboard!"}
                <ArrowRight className="size-4" />
              </Button>

              <button
                type="button"
                onClick={() => {
                  setView("test_quiz");
                  setQuizStep(0);
                }}
                className="w-full py-2 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors text-center"
              >
                ← Modificar respuestas del test
              </button>
            </div>
          </div>
        )}

        {/* ========================================================
            VISTA 5: VERIFICACIÓN DE CORREO ELECTRÓNICO
        ======================================================== */}
        {view === "verify_email" && (
          <div className="max-w-md mx-auto rounded-2xl bg-card border border-hairline p-6 md:p-8 text-center space-y-5 shadow-xl animate-in fade-in duration-300">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand/15 text-brand">
              <Mail className="size-7" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground">Verifica tu correo electrónico</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Enviamos un enlace de confirmación a{" "}
                <strong className="text-foreground">{pendingVerifyEmail}</strong>. Ábrelo para activar tu negocio y
                evitar cuentas duplicadas.
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <Button
                type="button"
                variant="brand"
                disabled={resendCooldown > 0}
                onClick={handleResendEmail}
                className="w-full h-10 text-xs font-semibold"
              >
                {resendCooldown > 0
                  ? `Reenviar enlace en ${resendCooldown}s`
                  : "Reenviar correo de verificación"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setView("login");
                  setErrorMsg(null);
                }}
                className="w-full py-2 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Volver a Iniciar Sesión
              </button>
            </div>
          </div>
        )}
      </main>

      <LegalFooter className="mt-8" />
    </div>
  );
}
