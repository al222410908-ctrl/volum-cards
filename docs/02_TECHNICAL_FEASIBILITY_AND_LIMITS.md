# Análisis de Viabilidad Técnica, Límites y Normativas Legales

Este documento detalla qué se puede hacer, qué NO se puede hacer y cuáles son las restricciones técnicas y legales al interactuar con **Apple Wallet**, **Google Wallet**, **NFC**, **Geolocalización** y **Google Reviews**.

---

## 1. Apple Wallet (`.pkpass`)

### Qué SÍ se puede hacer:
- **Generación de Pases Nativos:** Crear archivos `.pkpass` dinámicos (tipo `storeCard` o `coupon`) con el logo del negocio, código de barras/QR, colores personalizados, saldo de puntos o sellos visuales.
- **Notificaciones en Pantalla de Bloqueo por Geolocalización:**
  - Se pueden asociar hasta **10 ubicaciones geográficas** (latitud y longitud) por pase.
  - Cuando el cliente entra al radio de proximidad (generalmente ~100 metros determinado por iOS), el pase muestra un aviso nativo en la pantalla de bloqueo sin necesidad de una app instalada.
  - Se puede definir un texto relevante personalizado: *"¡Estás cerca de Café Volum! Pasa por tu sello diario."*
- **Soporte de Beacons (iBeacon):** Permite disparar la tarjeta en interiores específicos (ej. entrada exacta o caja) mediante UUID, Major y Minor.
- **Actualizaciones Remotas en Vivo (Push Notifications):**
  - Cuando el cajero agrega un punto, el servidor envía una notificación silenciosa a Apple Push Notification Service (APNs).
  - El iPhone del cliente descarga el pase actualizado y muestra una notificación en pantalla: *"Has recibido 1 sello nuevo. Tienes 4 de 10 sellos."*
- **Reverso del Pase (Pass Back):** Enlaces directos a redes sociales, sitio web del negocio, teléfono, términos y condiciones y enlace a Google Maps.

### Qué NO se puede hacer o tiene restricciones críticas:
- **NFC Nativo de Apple Wallet (Apple VAS - Value Added Services):**
  - **Mito común:** *"Pones un sticker NFC de $1 dólar en la mesa y lee la tarjeta que está adentro de Apple Wallet"*. **FALSO.**
  - **Realidad técnica:** Para que una terminal física extraiga el pase directamente desde Apple Wallet vía NFC (sin que el usuario abra el QR), se requiere la certificación **Apple VAS Protocol**. Esto requiere terminales de pago compatibles con VAS (como ciertas terminales de Square, Verifone, Clover con software especial) y la aprobación directa de Apple para un certificado VAS.
  - **La solución práctica (Fase 1):** Usar el **código QR dinámico** en la tarjeta para escaneo por parte del cajero, o usar **stickers NFC pasivos en el mostrador** que al ser tocados abren el enlace web para que el cliente descargue su pase o registre su asistencia.
- **Requisitos de Infraestructura Obligatorios:**
  - Requiere una cuenta activa de **Apple Developer Program** ($99 USD/año).
  - Creación de un **Pass Type ID** y un **Certificado de Firma Criptográfica (WWDR)** para firmar digitalmente cada `.pkpass` con SHA-256 / PKCS#7. Si el pase no está firmado con un certificado válido de Apple, iOS lo rechaza inmediatamente.

---

## 2. Google Wallet (Google Wallet API)

### Qué SÍ se puede hacer:
- **Creación de Pases de Fidelización (`LoyaltyCard`):** Mediante la API de Google Wallet y JWT (JSON Web Tokens).
- **Botón Oficial "Save to Google Wallet":** Integrable en cualquier sitio web o correo electrónico.
- **Notificaciones Geográficas:** Al igual que Apple, permite vincular coordenadas geográficas o Google Place IDs para desplegar notificaciones nativas de proximidad.
- **Actualizaciones Push Automáticas:** Google se encarga de actualizar el pase en el teléfono del usuario en tiempo real vía Google Play Services en cuanto se actualiza el objeto en la API.
- **Mensajes de Texto en el Pase:** Envío de notificaciones directas a la bandeja del pase (ej. promociones por cumpleaños, eventos especiales).

### Qué NO se puede hacer o tiene restricciones críticas:
- **NFC Nativo de Google Wallet (Google SmartTap):**
  - Al igual que Apple VAS, SmartTap requiere terminales de punto de venta certificadas y un acuerdo especial con Google.
  - Para el MVP, la lectura mediante cámara/escáner de código de barras/QR sigue siendo el estándar más escalable y económico.
- **Requisitos de Infraestructura Obligatorios:**
  - Cuenta en **Google Pay & Wallet Console** aprobada como Emisor de Pases (Issuer Account).
  - Clave de cuenta de servicio de Google Cloud (Service Account Key) para autenticar las peticiones a la API REST.

---

## 3. Integración con Reseñas de Google (Google Reviews)

### Marco Legal y Políticas de Google (¡MUY IMPORTANTE!):
Google tiene directrices muy estrictas respecto a las reseñas en Google Business Profile:
1. **Prohibición de "Review Gating":**
   - Google sanciona prácticas donde se pregunta al cliente *"¿Te gustó el servicio? Sí / No"* y si dice *"Sí"* lo mandan a Google, pero si dice *"No"* lo desvían a un formulario interno privado ocultando la opción de calificar en Google.
2. **Prohibición de Reseñas Incentivadas:**
   - **ESTÁ PROHIBIDO** ofrecer puntos, dinero, regalos o sellos a cambio de escribir una reseña (positiva o negativa). Si Google detecta un flujo automatizado de incentivos o reportes de clientes, puede suspender o eliminar la ficha del negocio de Google Maps.

### La Estrategia Correcta y 100% Legal:
- **Momento "Peak Satisfaction" (Pico de Alegría):**
  - Cuando un cliente canjea su recompensa (ej. "¡Felicidades, ganaste tu postre gratis!"), la pantalla del cajero o la notificación push envía un mensaje de felicitación:
    > *"¡Esperamos que disfrutes tu recompensa! Nos encantaría conocer tu opinión en Google: [Enlace Directo a Reseña]"*
- **Uso del enlace directo oficial (`Place ID review link`):**
  - El sistema genera el enlace directo de un clic a la ventana de 5 estrellas de Google: `https://search.google.com/local/writereview?placeid={PLACE_ID}`.
  - Se promueve la calificación sincera sin condicionar la entrega del premio a la reseña.

---

## 4. Geofencing y Activación de Tarjetas

### Cómo funciona técnicamente:
1. **Activación de proximidad:**
   - En el panel de control del negocio, el comerciante ingresa su dirección física.
   - El backend convierte la dirección en coordenadas geográficas (latitud, longitud).
   - Se inyecta en el archivo del pase `.pkpass` y en el objeto de Google Wallet.
2. **Consumo de batería:**
   - Ni Apple Wallet ni Google Wallet consumen batería extra del usuario porque delegan la geovalla a los servicios de bajo consumo del sistema operativo (Cell Tower + Wi-Fi Triangulation + GPS solo en proximidad).
3. **Interruptor de Control (Toggle):**
   - El panel de control permitirá al comerciante encender o apagar las alertas de proximidad para cada sucursal o campaña con un solo clic. Al desactivarlo, el backend actualiza el pase de todos los clientes sin las coordenadas.

---

## 5. Resumen de Viabilidad

| Funcionalidad | Viabilidad | Nivel de Complejidad | Solución Recomendada |
| :--- | :---: | :---: | :--- |
| Tarjeta en Apple Wallet | 100% Viable | Media | Archivo `.pkpass` con certificado Apple Developer. |
| Tarjeta en Google Wallet | 100% Viable | Media | Google Wallet REST API + JWT. |
| Push al sumar puntos | 100% Viable | Media | APNs + Google Wallet API backend events. |
| Notificación de proximidad (Geofence) | 100% Viable | Baja/Media | 10 Coordenadas nativas en el pase. |
| Escáner de Validaciones (Cajero) | 100% Viable | Baja | PWA móvil con lector de cámara (HTML5 QR Scanner). |
| Sticker NFC en mostrador | 100% Viable | Baja | NTAG213 con URL de pase o de registro. |
| NFC directo desde Wallet | Condicional | Alta (Costosa) | Reservar para Fase Enterprise (requiere terminal VAS). |
| Enlace a Reseña de Google | 100% Viable | Baja | Enlace Place ID en momentos de redención (sin gating ilegal). |
