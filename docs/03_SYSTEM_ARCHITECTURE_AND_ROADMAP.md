# Arquitectura del Sistema, Requerimientos Técnicos y Plan de Trabajo (Roadmap)

Este documento define la arquitectura técnica de **VolumCards**, los requisitos que el equipo de desarrollo necesita para trabajar y el plan de ejecución por fases sin escribir código apresurado.

---

## 1. Arquitectura General del Sistema

```
                        ┌────────────────────────────────────────────────────────┐
                        │                   USUARIO FINAL                        │
                        │   - Apple Wallet (.pkpass)                             │
                        │   - Google Wallet (Pass)                               │
                        │   - Notificaciones Lockscreen (Geofencing)             │
                        └───────────────────────┬────────────────────────────────┘
                                                │
                          Escanea QR o Toca NFC │ Muestra QR del Pase
                                                ▼
     ┌────────────────────────┐                   ┌────────────────────────┐
     │  Mostrador / Mesa      │                   │  Caja / Empleado       │
     │  - Sticker NFC / QR    │                   │  - Web PWA Escáner     │
     │  - Landing de Pase     │                   │  - Valida y suma puntos│
     └───────────┬────────────┘                   └───────────┬────────────┘
                 │                                            │
                 │ HTTP / REST                                │ HTTP / REST (Auth)
                 ▼                                            ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           API BACKEND CENTRAL (VolumCards)                      │
│                                                                                 │
│   ├── Módulo de Comercios (Tenants, Sucursales, Geofences)                      │
│   ├── Motor de Pases (Apple .pkpass builder & Google Wallet API client)         │
│   ├── Endpoint del Protocolo Apple Wallet Web Service (/v1/passes, /v1/devices) │
│   ├── Gestor de Sellos / Puntos y Reglas Antifraude                             │
│   └── Conector de Reseñas de Google (Place ID & Feedback Redirect)              │
└───────────────────────┬─────────────────────────────────┬───────────────────────┘
                        │                                 │
                        ▼                                 ▼
         ┌──────────────────────────────┐  ┌──────────────────────────────┐
         │     Base de Datos Relacional │  │     Servicios Externos       │
         │     - PostgreSQL             │  │     - Apple APNs (Push)      │
         │     - Redis (Colas y Cache)  │  │     - Google Wallet API      │
         │     - S3/Storage (Logos)     │  │     - Google Places API      │
         └──────────────────────────────┘  └──────────────────────────────┘
```

---

## 2. Componentes de la Plataforma

### 2.1. Portal del Comercio (Merchant Dashboard)
- **Tecnología recomendada:** Next.js (React) + Tailwind CSS + Lucide Icons + Shadcn UI.
- **Funcionalidades:**
  - Diseñador visual de la tarjeta (selección de colores, subir logotipo, iconografía y textos).
  - Configuración de recompensas (ej. Tarjeta de 8 sellos con premio al completar).
  - Gestión de sucursales: Mapa interactivo para marcar coordenadas geográficas y radio de geovalla (activable/desactivable).
  - Estadísticas: Clientes recurrentes, pases instalados, retención y sellos otorgados hoy/mes.
  - Enlace oficial a Google Business Profile para incentivar reseñas.

### 2.2. Web App del Cajero (Cashier Scanner PWA)
- **Tecnología recomendada:** Progressive Web App (PWA) instalable en el móvil del empleado o tablet de caja.
- **Funcionalidades:**
  - Lector ultra rápido de cámara para códigos QR.
  - Interfaz simple de un solo toque: "Sumar 1 Sello" o "Canjear Premio".
  - Verificación visual (sonido de éxito y animación de sellos).
  - PIN de seguridad por empleado para auditar quién otorgó cada sello.

### 2.3. Landing de Captación del Cliente (Pass Onboarding)
- **Tecnología recomendada:** Página web móvil ultraligera (Next.js SSR).
- **Flujo:**
  - El cliente acerca su teléfono al sticker NFC o escanea el QR en la mesa/mostrador.
  - Se abre una pantalla rápida con la marca del local: *"Obtén tu tarjeta de lealtad en 5 segundos"*.
  - El cliente ingresa su nombre y WhatsApp/correo (opcional, configurable por el negocio).
  - Si es iPhone: Botón **"Añadir a Apple Wallet"** (descarga instantánea del archivo firmado).
  - Si es Android: Botón **"Guardar en Google Wallet"** (redirección a la app nativa de Google Wallet).

### 2.4. Backend y Microservicio de Pases
- **Tecnología recomendada:** Node.js (TypeScript con NestJS o Express) o Python (FastAPI).
- **Librerías clave:**
  - `passkit-generator` o implementación directa con OpenSSL para empaquetar y firmar el zip `.pkpass` con certificados criptográficos Apple.
  - `@googleapis/walletobjects` para interactuar con Google Wallet API.
  - Webhook Apple Web Service (`/v1/...`) para atender las peticiones automáticas de actualización de los iPhone.

---

## 3. Requerimientos Previos para Programadores

Para que el equipo de programación pueda implementar esto sin bloqueos, se requieren las siguientes cuentas y credenciales:

1. **Apple Developer Account ($99 USD/año):**
   - Necesario para emitir el certificado **Pass Type ID** (`pass.com.volumcards.loyalty`) y el certificado **Apple Worldwide Developer Relations (WWDR)**.
   - Sin esta cuenta, los dispositivos iOS mostrarán un error fatal de *"Pase no válido"*.
2. **Cuenta de Google Cloud y Google Pay Issuer:**
   - Habilitar **Google Wallet API**.
   - Crear una cuenta de emisor en la consola de Google Pay & Wallet.
   - Descargar la llave privada de la cuenta de servicio (`service-account-key.json`).
3. **Servidor con IP pública y Dominio con Certificado SSL (HTTPS):**
   - Apple Wallet exige de forma estricta que todas las comunicaciones de actualización (`webServiceURL`) usen HTTPS con certificados de una autoridad certificadora reconocida (Let's Encrypt o Cloudflare son válidos).
4. **Google Places API Key:**
   - Para autocompletar la dirección del negocio en el panel y extraer automáticamente el `Place ID` para las reseñas de Google.

---

## 4. Plan de Fases Estratégico (Roadmap Paso a Paso)

```
[ Fase 0: Fundamentos y Legal ]
  - Gestión de cuentas Apple Dev & Google Issuer.
  - Definición de política de privacidad y términos para comercios.
         │
         ▼
[ Fase 1: Arquitectura y Diseño de Datos ]
  - Modelado de base de datos (PostgreSQL: comercios, pases, sellos, logs).
  - Wireframes del Dashboard y de la PWA del Cajero.
         │
         ▼
[ Fase 2: Prueba de Concepto (PoC) de Pases ]
  - Generación del primer `.pkpass` de prueba con logo, QR y geovalla (Prueba en iPhone real).
  - Generación del primer pase en Google Wallet (Prueba en Android real).
  - Prueba de actualización push (sumar un sello y ver cómo vibra el teléfono con el nuevo saldo).
         │
         ▼
[ Fase 3: Desarrollo del Core (MVP) ]
  - Construcción del Dashboard del Comercio (crear tarjeta, configurar negocio y geovalla).
  - Construcción de la PWA del Cajero (lector QR y sumador de sellos).
  - Integración del enlace directo de Google Reviews post-canje.
         │
         ▼
[ Fase 4: Pruebas Piloto y Despliegue ]
  - Prueba piloto en 2-3 negocios reales (cafetería o barbería local).
  - Verificación de stickers NFC / QR en mostrador.
  - Auditoría de rendimiento y seguridad.
```
