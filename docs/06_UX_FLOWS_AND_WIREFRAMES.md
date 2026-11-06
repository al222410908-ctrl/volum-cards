# Flujos de Usuario y Especificación de Wireframes (UX/UI)

Este documento describe con exactitud cada una de las pantallas, estados y flujos de interacción de las tres interfaces principales de **VolumCards**.

---

## 1. Flujo 1: Experiencia del Cliente (Customer Journey)

### Paso 1.1: Llegada y Captación (NFC / QR en Mostrador)
- **Acción:** El cliente toca con su celular el puck NFC o escanea el QR en el mostrador/mesa con su cámara.
- **Pantalla resultante:** `GET /c/[slug]` (ej. `volumcards.com/c/cafe-paradiso`)
  - **Header:** Logotipo del negocio con colores de marca.
  - **Título:** *"¡Bienvenido a Café Paradiso!"*
  - **Subtítulo:** *"Obtén tu primer café gratis acumulando 8 sellos."*
  - **Formulario ultracorto:**
    - Campo: *Tu Nombre* (Opcional o requerido según configure el negocio).
    - Campo: *WhatsApp o Correo* (Para respaldar la tarjeta y enviar recordatorios).
  - **Botón Principal:** `[ Obtener mi Tarjeta de Sellos ]`

### Paso 1.2: Instalación de la Tarjeta en el Teléfono
Al enviar el formulario, el sistema detecta automáticamente el sistema operativo del usuario:

#### Si es iPhone (iOS):
- Se muestra un banner/modal animado tipo "BottomSheet" inferior:
  > **Guía en 2 pasos para guardar en tu iPhone:**
  > 1. Toca el botón **Compartir** de Safari (icono cuadrado con flecha hacia arriba ⬆️ en la barra inferior).
  > 2. Selecciona **"Añadir a pantalla de inicio"** ➕.
- Al hacerlo, el ícono con el logo del negocio queda instalado en la pantalla de inicio del iPhone.
- Al abrirlo desde el ícono, se ejecuta en **pantalla completa (Standalone)** sin barra de direcciones.

#### Si es Android:
- Se muestran dos opciones claras:
  - Botón oficial: `[ Guardar en Google Wallet ]`
  - Botón secundario: `[ Añadir a Pantalla de Inicio ]`

### Paso 1.3: Pantalla Principal de la Tarjeta del Cliente (Card View)
```
┌───────────────────────────────────────────────┐
│              CAFÉ PARADISO ☕                 │
│                                               │
│  Hola, Carlos 👋                             │
│  Tienes 5 de 8 sellos                         │
│                                               │
│  ┌─────────────────────────────────────────┐  │
│  │  [☕]  [☕]  [☕]  [☕]                 │  │
│  │  [☕]  [⭕]  [⭕]  [🎁]                 │  │
│  │                                         │  │
│  │  ¡Te faltan 3 sellos para tu premio!    │  │
│  └─────────────────────────────────────────┘  │
│                                               │
│             Muestra este código en caja:      │
│                  ┌─────────────┐              │
│                  │  █▀▀█ █ █▀▀█│              │
│                  │  █▄▄█ █ █▄▄█│              │
│                  │  ▀▀▀▀ ▀ ▀▀▀▀│              │
│                  └─────────────┘              │
│               Código: CP-9842-X1              │
│                                               │
│  [📍 Ver ubicación y horarios]                 │
│  [ℹ️ Términos y condiciones]                  │
└───────────────────────────────────────────────┘
```

- **Efecto de Sello:** Cuando el cajero escanea el código, la pantalla del cliente se actualiza en tiempo real mediante WebSockets o SSE (Server-Sent Events), vibra (Haptic Feedback) y reproduce una animación del sello cayendo sobre el círculo vacío.
- **Estado de Premio:** Al llegar al sello 8, el código QR cambia a color dorado con la etiqueta *"¡PREMIO DISPONIBLE! Muestra este código para canjear tu café gratis"*.

---

## 2. Flujo 2: Experiencia del Cajero (Cashier POS Web App)

La PWA del cajero está optimizada para la máxima velocidad operativa durante las horas pico de atención.

### Paso 2.1: Acceso Seguro Rápido
- URL: `cajero.volumcards.com` o `volumcards.com/pos`
- El cajero selecciona su negocio e introduce un **PIN de 4 dígitos** (ej. `1234`).
- No requiere usuario ni contraseña complejos para no frenar la fila.

### Paso 2.2: Escáner de Alta Velocidad
```
┌───────────────────────────────────────────────┐
│               VOLUMCARDS POS 📷               │
│                                               │
│   ┌────────────────────────────────────────┐  │
│   │                                        │  │
│   │             [ ÁREA DE CÁMARA ]         │  │
│   │            Apunta al QR del cliente    │  │
│   │                                        │  │
│   └────────────────────────────────────────┘  │
│                                               │
│   O introduce el código manual:               │
│   [  CP-9842-X1         ]  [ Buscar ]         │
└───────────────────────────────────────────────┘
```

### Paso 2.3: Validación y Acción
En cuanto la cámara detecta el QR (menos de 500 ms), aparece una tarjeta flotante:
```
┌───────────────────────────────────────────────┐
│  Cliente: Carlos Mendoza                      │
│  Progreso actual: 5 / 8 sellos                │
│  Última visita: Hace 2 días                   │
│                                               │
│   ┌────────────────────────────────────────┐  │
│   │        [ ⭐ AGREGAR 1 SELLO ]          │  │ (Botón Verde Gigante)
│   └────────────────────────────────────────┘  │
│                                               │
│   ┌────────────────────────────────────────┐  │
│   │   [ 🎁 CANJEAR PREMIO (Desactivado) ]   │  │ (Solo activo si tiene 8)
│   └────────────────────────────────────────┘  │
└───────────────────────────────────────────────┘
```
- Al presionar **[ AGREGAR 1 SELLO ]**:
  - Sonido de confirmación (Beep positivo).
  - La pantalla vuelve automáticamente al modo escáner en 1.5 segundos para atender al siguiente cliente en la fila.

---

## 3. Flujo 3: Activación del Acelerador de Reseñas de Google

```mermaid
sequenceDiagram
    autonumber
    actor Cliente
    actor Cajero
    participant Sistema as VolumCards
    participant Google as Google Maps Review

    Cliente->>Cajero: Muestra su QR con premio disponible (8 sellos)
    Cajero->>Sistema: Presiona "Canjear Premio"
    Sistema-->>Cajero: Canje confirmado con éxito
    Sistema-->>Cliente: Pantalla cambia a "¡Premio Entregado! Disfrútalo"
    Note over Cliente,Sistema: Momento Pico de Satisfacción (Peak Delight)
    Sistema->>Cliente: Muestra modal "¿Te encanta Café Paradiso?"
    Cliente->>Sistema: Pulsa botón "Escribir Reseña en Google"
    Sistema->>Google: Redirección directa al Place ID con 5 estrellas pre-abiertas
    Cliente->>Google: Escribe su reseña sincera
```

---

## 4. Flujo 4: Panel del Negocio (Merchant Dashboard)

### Vistas Clave:
1. **Diseñador de Tarjeta:**
   - Selector de colores (Fondo, iconos, texto).
   - Subida de logotipo e imagen de sello (ej. taza de café, tijeras, dona).
   - Selector de meta: "¿Cuántos sellos para el premio?" (ej. 6, 8, 10).
   - Vista previa en tiempo real tipo mockup de iPhone y Android a la derecha.
2. **Kit de Mostrador para Imprimir:**
   - Botón *"Descargar Kit de Mostrador (PDF)"*: Genera un flyer imprimible tamaño carta o media carta listo para colocar en acrílico con el QR de alta resolución y el texto *"Acerca tu celular o escanea aquí"*.
3. **Métricas de Retención:**
   - Total de clientes registrados.
   - Visitas recurrentes por semana/mes.
   - Tasa de retorno de clientes (cuántos vuelven tras su primer sello).
   - Clics hacia las reseñas de Google Maps.
