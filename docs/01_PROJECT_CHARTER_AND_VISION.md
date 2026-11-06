# VolumCards - Documento de Inicio de Proyecto (Project Charter)

## 1. Misión
Empoderar a negocios físicos e independientes (restaurantes, cafeterías, salones, tiendas de retail, etc.) con una infraestructura de fidelización digital de vanguardia, eliminando las tarjetas de papel obsoletas y conectando de forma invisible la billetera del cliente (Apple Wallet y Google Wallet) con incentivos de recompensa, marketing de proximidad y aceleración de reputación digital en Google.

## 2. Visión
Convertirse en la plataforma estándar de retención y fidelización de clientes para el comercio físico en Hispanoamérica, transformando cada visita a un local en una relación recurrente medible, mediatizada por la tecnología nativa de los smartphones (Wallet, NFC, Geofencing y Notificaciones) sin necesidad de que el usuario descargue una app adicional.

---

## 3. Propuesta de Valor
- **Cero fricción para el cliente final:** No requiere descargar apps de la App Store o Play Store. El pase vive de forma nativa en Apple Wallet o Google Wallet.
- **Enganche omnicanal:** 
  - Notificaciones en pantalla de bloqueo al pasar cerca del local (Geofencing nativo).
  - Actualización dinámica del saldo de puntos/sellos en tiempo real mediante Push Notifications.
  - Generación de reseñas orgánicas en Google Business Profile al fidelizar clientes satisfechos.
- **Operatividad sencilla para el comercio:** El cajero o negocio valida sellos y canjes mediante una aplicación web/PWA desde cualquier teléfono, tablet o terminal actual, o mediante stickers NFC/QR en mostrador.

---

## 4. Alcance del Proyecto (Scope Definition)

### 4.1. En Alcance (In-Scope - Lo que SÍ se hará)
1. **Generador y Gestor de Pases Digitales:**
   - Creación de plantillas visuales de pases (Store Card / Loyalty Card) para Apple Wallet (`.pkpass`) y Google Wallet (`Google Wallet API`).
   - Personalización por negocio: logo, colores, textos, niveles de recompensa y términos.
   - Enlace "Añadir a Apple Wallet" y "Guardar en Google Wallet" generado vía web o QR.
2. **Sistema de Acumulación y Redención (Puntos / Sellos):**
   - Lógica de tarjetas de sellos (ej. "Compra 9 cafés, el décimo es gratis") o puntos por consumo/visita.
   - Validación antifraude (límite de sellos por intervalo de tiempo para evitar auto-escaneos seguidos).
3. **Escaneo y Validación en Punto de Venta:**
   - **Terminal Web/PWA para Cajeros:** Escáner con cámara para leer el QR del pase del cliente y sumarle puntos o canjear recompensas.
   - **Stickers/Pucks NFC y QR de mesa/mostrador:** Permite al cliente aproximar su teléfono para abrir el flujo de bienvenida, registro y registro de visita.
4. **Notificaciones de Proximidad (Geofencing & Beacon):**
   - Configuración de hasta 10 sucursales por tarjeta.
   - Mensajes automáticos en pantalla de bloqueo cuando el cliente está dentro del perímetro del negocio (ej. *"¡Pasa por tu café hoy y obtén doble sello!"*).
5. **Módulo de Reputación y Reseñas en Google:**
   - Detección del momento de mayor satisfacción (ej. al recibir un sello o canjear un premio).
   - Canalización estratégica hacia la ficha de Google Business Profile para incentivar reseñas de 5 estrellas.
6. **Panel de Control para Negocios (Merchant Admin Dashboard):**
   - Métricas: Clientes registrados, pases activos vs. borrados, visitas recurrentes, premios canjeados.
   - Configuración de sucursales, geo-coordenadas y mensajes push.
   - Base de datos de clientes (CRM básico: nombre, teléfono/email si se solicita, fecha de última visita).

---

### 4.2. Fuera de Alcance Inicial (Out-of-Scope para Fase 1 / MVP)
- Integraciones directas a sistemas de POS propietarios complejos (Oracle Micros, SAP, NCR Aloha). En su lugar se utilizará el Web POS Validator universal en PWA.
- Terminales de hardware dedicadas propietarias fabricadas a medida.
- Procesamiento de pagos directos dentro del pase (el pase es de fidelización, no tarjeta de crédito prepagada financiera regulada tipo Fintech/SPEI).

---

## 5. Stakeholders y Roles del Proyecto

| Rol | Responsabilidad Principal |
| :--- | :--- |
| **Product Manager / Founder** | Definición de reglas de negocio, validación comercial y priorización. |
| **Tech Lead / Arquitecto** | Definición de microservicios, seguridad, infraestructura y certificados Apple/Google. |
| **Backend & Cloud Engineer** | APIs REST, colas de notificaciones push (APNs/Google), firmado PKCS#7 y base de datos. |
| **Frontend Engineer (Dashboard & PWA)** | Dashboard del comerciante, App PWA de escaneo para cajeros y Landing de onboarding. |
| **Diseñador UX/UI** | Experiencia de usuario, adaptabilidad a guías visuales de Apple Wallet y Google Material. |
| **Especialista Legal / Cumplimiento** | Términos de servicio, privacidad GDPR/LFPDPPP y cumplimiento estricto de Google Reviews. |
