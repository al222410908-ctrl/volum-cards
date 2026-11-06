# Arquitectura del Backend, Endpoints y Guía de Pruebas - VolumCards

Este documento especifica la infraestructura, modelos de datos, endpoints del API y requisitos técnicos para que el backend de **VolumCards** funcione al 100% conectado con el frontend.

---

## 1. Visión General del Backend

El backend de VolumCards opera como un **motor central de fidelización multi-inquilino (multi-tenant)** con 4 responsabilidades principales:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        MOTOR BACKEND (VolumCards)                      │
├────────────────────────────────────────────────────────────────────────┤
│ 1. GESTOR DE PASES (Emisión, Seriales Únicos y Sync en Tiempo Real)    │
│ 2. REGLAS DE NEGOCIO & ANTIFRAUDE (Cooldown, Sellos, Canje de Premios) │
│ 3. CONECTOR GOOGLE WALLET API (Generación de JWT y Pases LoyaltyClass) │
│ 4. ACELERADOR DE GOOGLE REVIEWS & ANALÍTICA GA4 (Place ID y Eventos)   │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
               ┌───────────────────┼───────────────────┐
               ▼                   ▼                   ▼
        ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
        │   Cliente   │     │   Cajero    │     │   Admin     │
        │  (PWA / QR) │     │  (POS Web)  │     │ (Dashboard) │
        └─────────────┘     └─────────────┘     └─────────────┘
```

---

## 2. Decisiones de Stack Tecnológico para el Backend

Existen dos opciones de arquitectura para el backend:

### Opción A (Recomendada): Next.js Route Handlers (`src/app/api/...`)
- **Ventaja:** Todo vive en un solo repositorio unificado (Monorepo).
- **Tipado compartido:** El frontend y el backend comparten las mismas interfaces de TypeScript.
- **Despliegue en 1 clic:** Se sube a Vercel, Railway o Docker sin configurar dos servidores separados.
- **Base de Datos:** PostgreSQL conectado mediante **Prisma ORM** o **Drizzle ORM**.

### Opción B: Backend Independiente (Node.js / Express o NestJS)
- Si prefieres separar completamente el backend del frontend en repositorios distintos.

---

## 3. Mapa de Endpoints del API REST

### 3.1. Módulo de Pases del Cliente (Customer & Pass Engine)
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `POST` | `/api/passes/issue` | Emite una nueva tarjeta digital al escanear el QR/NFC en mostrador. Devuelve el serial y datos del cliente. |
| `GET` | `/api/passes/:serial` | Obtiene el estado actual del pase (sellos acumulados, meta, estado de premio, reloj antifraude). |
| `GET` | `/api/passes/:serial/stream` | Conexión en tiempo real (Server-Sent Events / SSE) para que el teléfono del cliente vibre y se selle en vivo cuando el cajero escanea. |
| `GET` | `/api/passes/:serial/google-wallet` | Genera el JWT oficial de Google Wallet con el botón *"Save to Google Wallet"*. |

### 3.2. Módulo del Cajero (POS Terminal & Antifraude)
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `POST` | `/api/pos/auth` | Login ultra rápido de cajero mediante PIN de 4 dígitos. |
| `POST` | `/api/pos/scan` | Identifica al cliente por código QR o serial y devuelve su balance de sellos e historial. |
| `POST` | `/api/pos/stamp` | Agrega +1 (o +N) sellos. **Verifica cooldown antifraude** y registra quién otorgó el sello. |
| `POST` | `/api/pos/redeem` | Canjea el premio al completar los sellos, reinicia el ciclo y devuelve el enlace de reseña de Google Maps. |

### 3.3. Módulo de Administración (Merchant Dashboard)
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/admin/metrics` | KPIs principales: Pases activos, visitas hoy/mes, tasa de retorno y reseñas generadas. |
| `GET` | `/api/admin/customers` | Libro mayor de clientes con paginación, filtros de búsqueda y ranking de fidelidad. |
| `PATCH` | `/api/admin/rules` | Configura el nombre del comercio, meta de sellos, premio, Place ID de Google y GA4 ID. |
| `GET` | `/api/admin/qr-kit` | Genera el código QR vectorial listo para imprimir en acrílicos de mostrador o mesas. |

---

## 4. Requerimientos para Arrancar y Hacer Pruebas

Para que el backend esté 100% operativo y podamos probar el flujo completo:

1. **Base de Datos Relacional (PostgreSQL):**
   - Una URL de conexión a PostgreSQL (ej. instancia gratuita en **Supabase**, **Neon.tech**, o un PostgreSQL local).
   - Opcional para pruebas ultrarrápidas de desarrollo: podemos iniciar con **SQLite** con Prisma y migrar a PostgreSQL con solo cambiar 1 línea en `.env`.
2. **Repositorio del Frontend:**
   - La estructura de pantallas y componentes que preparaste en Lovable para integrarlos directamente con los endpoints del API.
3. **Credenciales de Google (Opcionales para la fase inicial):**
   - **Google Place ID:** Identificador de Google Maps del negocio para el botón de reseñas.
   - **Service Account de Google Cloud:** Solo se requiere cuando queramos firmar pases reales en Google Wallet en producción. Para pruebas locales, el simulador PWA funciona de inmediato.
