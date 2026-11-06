# Prompt Maestro para Lovable.dev (VolumCards System)

Copia y pega el siguiente bloque directamente en Lovable para generar la plataforma con la máxima calidad visual, fluidez y arquitectura profesional:

---

```markdown
Actúa como un Lead Product Designer y Frontend Architect de clase mundial (estilo Linear, Stripe, Square y Vercel). 
Quiero que construyas "VolumCards": una plataforma SaaS de fidelización y retención de clientes para negocios físicos (cafeterías, barberías, gimnasios, spas, boutiques, veterinarias) que elimina las tarjetas de papel obsoletas y utiliza PWA interactiva para iOS, Google Wallet en Android, un escáner POS para cajeros y un acelerador de reseñas de Google Maps.

CRITERIOS ESTÉTICOS OBLIGATORIOS (ANTI-AI SLOP):
1. Cero clichés de IA: PROHIBIDO usar degradados genéricos violeta-a-cian sobre fondo negro, tarjetas idénticas con iconos en círculos de colores o sombras difusas gigantescas.
2. Dirección visual: "Industrial Craft & Luxury Physical Pass". Paleta en obsidiana profunda (#07080B, #0E1017), micro-bordes de 1px nítidos (border-white/[0.08]), rim light interior (ring-1 ring-inset ring-white/[0.05]) y contraste tipográfico editorial fuerte (display bold con tracking-tighter combinado con metadata técnica en font-mono uppercase).
3. Feedback físico táctil: botones con active:scale-[0.98], animaciones de estampado elástico, sonido sintetizado con Web Audio API (sin archivos mp3 externos) y confeti al desbloquear recompensas.
4. Universal para cualquier negocio: incluye un selector interactivo en la barra superior que adapte en 1 clic los colores, iconos, unidad de sello y premios para:
   - Cafetería de Especialidad (Consumos / Bebida Gratis)
   - Barbería & Grooming Club (Cortes / Afeitado con Toalla Caliente)
   - Fitness Studio & Gym (Sesiones / Shake de Proteína Pro)
   - Spa & Wellness Lounge (Tratamientos / Masaje de 35 min)
   - Boutique & Retail (Compras / Cupón de $300 MXN)
   - Veterinaria & Pet Care (Baños / Spa Canino)

LA PLATAFORMA DEBE TENER 3 APLICACIONES INTERCONECTADAS EN UN SOLO PROYECTO:

1. APLICACIÓN 1: TARJETA DIGITAL DE LEALTAD (PWA CLIENTE - /card)
- Proporciones físicas de Apple Wallet Pass vertical (max-w-[380px] centrado).
- Cabecera de la marca con logotipo, categoría, nombre del local y símbolo contactless NFC (Wifi icon rotate-90).
- Fila del titular (Carlos Mendoza, Nivel Gold VIP) con balance de sellos grande en tipografía mono.
- Rejilla física troquelada de sellos (5 a 10 sellos según el negocio): los vacíos lucen como bajo relieve troquelado; los marcados tienen el icono del rubro estampado con checkmark verde y animación de impacto.
- Módulo de Código QR con rotación criptográfica TOTP (reloj en tiempo real segundo a segundo con cuenta regresiva de 60s para disuadir capturas de pantalla fijas).
- Botón "Guardar en iPhone" que abre un BottomSheet/Modal interactivo explicando en 2 pasos cómo pulsar "Compartir ⬆️ -> Añadir a inicio ➕" en Safari.
- Botón interactivo "+1 Sello" para probar la animación y sonido.
- Al completar los sellos, botón "Canjear Premio" que dispara confeti y abre el Modal Acelerador de Reseñas de Google con 5 estrellas y enlace directo al Place ID de Google Maps.

2. APLICACIÓN 2: TERMINAL POS DEL CAJERO (/pos)
- Diseñada como el software de un datáfono o terminal inteligente física de mano (tipo Square Terminal / Clover Flex).
- Barra de estado del hardware en tiempo real: batería 98%, estado Wi-Fi Online, ID de terminal "POS-TERM #01" y cajero en turno.
- Visor de cámara táctico con retícula óptica, esquinas de encuadre y haz láser animado.
- Buscador manual y botón "Simular Lectura de Cámara (0.3s)" con sonido de pitido (beep).
- Al escanear, carga la tarjeta del cliente identificado con su foto/inicial, balance actual, última visita y dos botones de alta velocidad:
  - Botón gigante verde: [+1 SELLO]
  - Botón dorado pulsante: [CANJEAR PREMIO] (solo habilitado si completó la meta)
- Cooldown antifraude activo (temporizador de 10s para evitar dobles sellados por error).
- Historial en vivo de las últimas transacciones realizadas durante el turno.

3. APLICACIÓN 3: PANEL DE ADMINISTRACIÓN (/admin)
- 100% Responsive:
  - En Desktop: Sidebar lateral izquierdo completo con logo, comercio activo y enlaces.
  - En Teléfonos Móviles (< 768px): El sidebar se oculta y aparece un BOTTOM NAVIGATION BAR (menú inferior fijo) con los botones [Inicio, Pases, Analítica, Reglas] y un botón central elevado y destacado de escáner [📷 Escáner] para operar con el pulgar.
- Pestaña Resumen (Overview):
  - Métricas type-first de alta densidad (sin cajas genéricas con iconos en círculos): "482 Pases Activos (+18%)", "1,420 Sellos Validados (84 hoy)", "94 Premios Canjeados", "74.8% Retorno en < 6 días".
  - Atribución de Tráfico GA4: Barras de distribución realistas (64% Sticker NFC mostrador, 24% QR mesas, 12% WhatsApp).
  - Módulo Google Business Profile: Calificación 4.9 ★★★★★ con 78 reseñas conseguidas y probador de enlace directo a Google Maps.
- Pestaña Clientes & Pases:
  - Tabla tipo Libro Mayor con cliente, teléfono, balance de sellos, premios reclamados, última visita y botón para añadir sellos manuales.
- Pestaña Reglas de Lealtad:
  - Diseñador para ajustar el nombre del negocio, meta de sellos (5, 6, 8, 10), unidad de sello y premio.

4. HUB DE INICIO (/)
- Header con ticker de telemetría técnica (latencia 22ms, TOTP activo, PWA Standalone).
- Asymmetrical Bento Grid con accesos directos a las 3 aplicaciones (Tarjeta PWA, Terminal POS, Panel Admin).
- Selector universal de giros de negocio en la parte superior para previsualizar el ecosistema en diferentes industrias.

Stack: React 18+, TypeScript, Tailwind CSS, Lucide Icons, canvas-confetti, qrcode.react. Todo el código debe ser modular, tipado estrictamente y libre de errores.
```
