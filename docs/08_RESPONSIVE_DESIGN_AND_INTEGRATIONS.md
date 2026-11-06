# Especificación de los 3 Módulos, Diseño Responsive e Integraciones (Google Analytics & Search Console)

Este documento detalla la estructura definitiva de las **3 aplicaciones del ecosistema VolumCards**, su comportamiento responsive en móviles, tablets y PCs, y la viabilidad técnica de las integraciones con Google.

---

## 1. Mapeo de las 3 Aplicaciones del Ecosistema

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                  ECOSISTEMA VOLUMCARDS                                 │
└────────────────────────────────────┬───────────────────────────────────────────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│   APLICACIÓN 1  │         │   APLICACIÓN 2  │         │   APLICACIÓN 3  │
│  PANEL DE ADMIN │         │   TARJETA PWA   │         │  CONECTOR GOOGLE│
│  Y ESCÁNER POS  │         │  CLIENTE (iOS)  │         │   WALLET (API)  │
│                 │         │                 │         │                 │
│ - Responsive    │         │ - "Add to Home" │         │ - Oficial (.jwt)│
│ - Sidebar / Bar │         │ - Standalone    │         │ - Push nativo   │
│ - Google Data   │         │ - Sellos anim.  │         │ - Gratis Android│
└─────────────────┘         └─────────────────┘         └─────────────────┘
```

---

## 2. APLICACIÓN 1: Panel de Administración & Terminal de Validación

Diseñado como una aplicación web integral que se transforma según el dispositivo:
- En **Escritorio / Laptop**: Panel gerencial completo con sidebar lateral, analítica avanzada, exportación de clientes y diseñador de tarjetas.
- En **Tablet / Mostrador**: Terminal híbrida de caja y estadísticas en tiempo real.
- En **Móvil (Cajero o Dueño en su teléfono)**: Menú inferior tipo App nativa (**Bottom Navigation Bar**), acceso rápido al escáner de cámara con un solo toque y visualización limpia de métricas sin desbordamiento horizontal.

### 2.1. Arquitectura de Responsive Design (Desktop vs. Mobile)

#### En Teléfonos Móviles (< 768px):
- **Ocultamiento del Sidebar:** El menú lateral tradicional desaparece por completo para no estorbar la pantalla.
- **Bottom Navigation Bar (Bar Menu inferior fijo):**
  ```
  ┌──────────────────────────────────────────────────────────┐
  │                                                          │
  │                  [ CONTENIDO / MÉTRICAS ]                │
  │                                                          │
  ├──────────────────────────────────────────────────────────┤
  │   [ 📊 Inicio ]   [ 📷 Escanear ]   [ 👥 Clientes ]  [ ⚙️ Más ]│  <-- Menú fijo abajo
  └──────────────────────────────────────────────────────────┘
  ```
  - El botón central `[ 📷 Escanear ]` tiene un diseño destacado (botón flotante/elevado) para que el empleado abra la cámara instantáneamente con el pulgar.
- **Header Compacto:** Logotipo pequeño, selector de sucursal y campana de notificaciones.

#### En Tablets (768px - 1024px):
- Barra lateral plegable (modo icono/hover) o menú superior responsivo adaptado para tocar con los dedos.
- Soporte para orientación horizontal en mostradores (modo punto de venta).

#### En Escritorio / PC (> 1024px):
- Sidebar fijo a la izquierda con opciones completas:
  - Resumen General (KPIs)
  - Clientes Frecuentes y Fidelización
  - Escáner Web de Respaldo
  - Diseñador de Tarjeta y Kit Imprimible
  - Integraciones (Google Analytics, Reseñas, Google Wallet)
  - Configuración de Sucursales y Geovallas

---

## 3. Viabilidad Técnica de Integraciones con Google en el Panel

### A. Google Analytics (GA4) — 100% Viable y Altamente Recomendado
- **Cómo funciona:**
  - El comercio puede ingresar su propio ID de medición de Google Analytics (ej: `G-XXXXXXX`) en su panel de configuración, O VolumCards le provee un panel de analítica integrado con la API de Google Analytics Data.
- **Qué métricas verá el negocio:**
  1. Cuántas personas abrieron su tarjeta de fidelización hoy/semana/mes.
  2. Fuentes de tráfico: ¿Llegaron por el sticker NFC, por el código QR de la mesa, o por un enlace en Instagram/WhatsApp?
  3. Duración de la sesión y tasa de instalación de la tarjeta en pantalla de inicio.
  4. Clics en el botón para ir a dejar reseña en Google Maps.

### B. Google Reviews & Google Business Profile — 100% Viable y Fundamental
- Conexión con el **Place ID** de la ficha del negocio.
- Detección de clics dirigidos a la ficha de reseñas.
- Contador de reseñas conseguidas post-canje de sellos.

### C. Google Search Console — ¿Qué tan viable es y para qué sirve realmente?
- **Análisis de viabilidad:**
  - *Google Search Console (GSC)* está diseñado para medir el posicionamiento orgánico en el buscador de Google (clics en búsquedas web, palabras clave que la gente teclea para encontrarte, impresiones orgánicas).
  - Para un negocio físico (ej. una cafetería o barbería local), el 95% de su visibilidad no viene de búsquedas orgánicas web clásicas, sino de **Google Maps / Google Business Profile** ("cafetería cerca de mí").
  - **Veredicto:** Es **técnicamente viable** mediante la API de Google Search Console, pero requiere que el comercio sea dueño verificado de un dominio web y autorice permisos de OAuth en Google.
  - **Recomendación Estratégica:**
    - **Prioridad 1 (Imprescindible):** Google Analytics 4 + Métricas internas de fidelización (clientes más frecuentes, visitas recurrentes, sellos).
    - **Prioridad 2 (Fase Avanzada):** Módulo opcional de Google Search Console para comercios que tengan su propio dominio corporativo verificado.

---

## 4. APLICACIÓN 2: Tarjeta PWA del Cliente (iOS / Safari)

- Diseñada específicamente para teléfonos móviles (`max-w-md` centrada en pantallas grandes).
- Manifest `display: standalone` con `apple-mobile-web-app-capable`.
- Icono con resolución retina (`apple-touch-icon`).
- Sellos interactivos animados que reaccionan al toque y al escaneo.
- Código QR único para validación rápida en caja.
- Prompt guiado de instalación en 2 pasos para usuarios de iPhone.

---

## 5. APLICACIÓN 3: Conector de Pases Google Wallet (Android)

- Backend endpoint que genera el pase firmado con JWT según la especificación de `LoyaltyCard` de Google Wallet.
- Botón oficial con diseño SVG estándar *"Save to Google Wallet"*.
- Notificaciones automáticas de saldo en teléfonos Android vía Google Play Services sin costo alguno.
