# CONTEXTO Y ESTRATEGIA MAESTRA - PROYECTO VOLUMCARDS
> Documento de Contexto Permanente (Single Source of Truth) para el desarrollo de VolumCards.

---

## 1. Resumen Ejecutivo y Ecosistema Completo

**VolumCards** es una plataforma de fidelización y retención de clientes multi-tenant para comercios físicos que combina:
- **Autenticación Centralizada y Aislamiento por Comercio (`/login`)**:
  - **Inicio de Sesión Directo al Dashboard**: El usuario ingresa sus credenciales o pulsa un perfil demo (Juanito - Cafetería, Clarita - Veterinaria, etc.) y pasa inmediatamente a su consola administrativa (`/admin`).
  - **Flujo de Registro con Mini Test Interactivo de Configuración de Negocio**:
    - **Paso 1**: Creación de credenciales del propietario (Nombre, Correo, Contraseña).
    - **Paso 2 (Mini Test en 5 preguntas)**:
      - 1. Identidad: Nombre comercial y ciudad.
      - 2. Giro: Categoría (Cafetería, Restaurante, Barbería, Veterinaria, Gym, Spa, Boutique).
      - 3. Unidad de lealtad: Qué cuenta como 1 sello (Consumo, Visita, Corte, Baño, Sesión).
      - 4. Gamificación: Meta de sellos (5, 6, 8, 10 sellos con cálculo de margen).
      - 5. Recompensa & Google Maps: Premio sugerido con 1 clic y Place ID para reseñas 5 estrellas.
    - **Paso 3**: Previsualización troquelada en vivo de la tarjeta PWA configurada, disparo de confeti y activación con pase directo al Dashboard.
  - El panel administrativo (`/admin`) está completamente aislado: al iniciar sesión, se bloquea al negocio del propietario, ocultando selectores públicos de comercios.
- **Frontend Lovable de Alta Gama (Vite + TanStack Router + Tailwind CSS + Radix UI)**.
- **Motor Backend Integrado y Persistente (REST API + Server-Sent Events en Node/Nitro)**:
  - Base de datos relacional persistente en disco (`data/volumcards-db.json`) con balance de sellos, transacciones auditadas, clientes y comerciantes.
  - Sincronización en tiempo real vía **Server-Sent Events (SSE)** en `/api/events`: cuando el cajero sella en el POS, la tarjeta del cliente se actualiza en vivo al instante en cualquier teléfono o pantalla.
- **Generador de Kit de Mostrador Imprimible (`/admin/kit`)**:
  - Generador gráfico en alta resolución para acrílicos de mesa (10x15 cm), carteles A5 y stickers.
  - Código QR vectorial dinámico, badge NFC y estilos `@media print` para imprimir directo a PDF.

---

## 2. Servidor de Desarrollo Activo y URLs
- **URL Local del Ecosistema:** `http://localhost:8080/`
  - Portal de Acceso para Comercios: `http://localhost:8080/login`
  - Consola de Administración (Aislada): `http://localhost:8080/admin`
  - Tarjeta PWA del Cliente: `http://localhost:8080/card`
  - Terminal POS del Cajero: `http://localhost:8080/pos`
  - Kit de Mostrador Imprimible: `http://localhost:8080/admin/kit`
- **Endpoints del API Backend:**
  - Login de comercios: `POST http://localhost:8080/api/auth/login`
  - Registro de comercio: `POST http://localhost:8080/api/auth/register`
  - Lista de comercios demo: `GET http://localhost:8080/api/auth/merchants`
  - Health check: `http://localhost:8080/api/health`
  - Estado del negocio: `http://localhost:8080/api/state?bizId=coffee`
  - Stream de eventos en tiempo real: `http://localhost:8080/api/events?bizId=coffee`

---

## 3. Pruebas Unitarias y Cobertura (Vitest)
El proyecto cuenta con suite de pruebas automatizadas completa ejecutada con `npm test`:
- `src/test/loyalty.test.ts`: Reglas puras de lealtad (cooldown, límites de sellos, canje).
- `src/test/backend-api.test.ts`: Validación de endpoints HTTP, cooldown, Google Wallet, autenticación multi-tenant (`login`, `register`, permisos).
- `src/test/app-routing.test.tsx`: Enrutamiento y renderizado de componentes.
- **Resultado:** 18 tests pasados exitosamente (100% verde).
- **Build de producción:** Generado sin errores (`npm run build`).

---

## 4. Resolución de Incidencia: Error Boundary al Finalizar el Test de Registro
- **Causa raíz:** Al registrar un nuevo comercio dinámico (ej. `bizId = "mi-cafe"`), el objeto estático `BUSINESSES` solo contenía los 6 giros precargados de demo. Al navegar al dashboard (`/admin`), los componentes intentaban leer `preset.icon`, `rules.venue`, `txns.length` o `balances` sobre valores `undefined`, provocando que el Error Boundary de TanStack Router mostrara la pantalla negra *"Esta página no cargó. Algo salió mal"*.
- **Solución implementada:**
  1. Se implementó `getBusinessPreset(bizId, rules, category)` en `src/lib/businesses.ts` que genera dinámicamente un preset válido con el icono de su industria para cualquier negocio nuevo registrado.
  2. En `src/lib/store.tsx`, el proveedor ahora garantiza `currentRules`, `currentBalances`, `currentTxns` y `currentPreset` con valores seguros por defecto, además de inyectar inmediatamente el nuevo negocio en el estado React en el callback de `registerMerchant`.
  3. En `src/routes/admin.tsx`, `admin.index.tsx`, `admin.pases.tsx`, `admin.reglas.tsx`, `admin.kit.tsx` y `pos.tsx`, se aplicó encadenamiento opcional (`preset?.icon || Store`, `rules?.venue`, `rules?.goal`) para proteger al 100% el renderizado contra cualquier campo ausente.
