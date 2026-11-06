# Sistema Antifraude y Seguridad Operativa

Cualquier sistema de fidelización sin medidas de seguridad es vulnerable a fraudes tanto por parte de clientes como de empleados deshonestos. Este documento detalla las reglas y algoritmos de protección que implementará **VolumCards**.

---

## 1. Vulnerabilidades Típicas y Soluciones de VolumCards

| Vulnerabilidad | Riesgo | Mecanismo de Defensa en VolumCards |
| :--- | :--- | :--- |
| **Auto-estampado rápido** | Un cliente o empleado escanea la misma tarjeta 10 veces seguidas para regalarse el premio. | **Regla de Cooldown:** Límite configurable de 1 sello cada $X$ minutos/horas por cliente. |
| **Captura de Pantalla Compartida** | Un cliente le toma foto a su QR y se lo pasa a 5 amigos para que todos sumen en la misma tarjeta. | **QR Dinámico (Rolling Token)** o validación con nombre del cliente en pantalla del cajero. |
| **Robo por empleados deshonestos** | Un empleado crea tarjetas falsas y se auto-asigna sellos al final del turno. | **Auditoría por PIN de empleado** y alertas de anomalías (ej. más de 5 sellos por minuto). |
| **Ataque por inyección al API** | Alguien intenta enviar peticiones HTTP `POST /api/stamps` directas al servidor. | **Firmado de petición con JWT y API Key de terminal POS autorizada.** |

---

## 2. Especificación Técnica de las Reglas de Protección

### 2.1. Ventana de Enfriamiento (Cooldown Period)
- Cada comercio puede configurar el tiempo mínimo que debe pasar entre un sello y otro para un mismo cliente:
  - Cafetería de paso: `30 minutos` (por si compra un café y luego un postre).
  - Restaurante de comida formal: `3 horas`.
  - Barbería / Spa: `12 horas` o `24 horas`.
- **Comportamiento en caja:** Si el cajero escanea la tarjeta de Carlos y ya recibió un sello hace 5 minutos, la PWA del cajero muestra un aviso preventivo:
  > ⚠️ *"Este cliente ya recibió un sello hace 5 minutos. ¿Deseas autorizar un sello extraordinario? [Sí, con PIN de supervisor] / [Cancelar]"*.

### 2.2. Código QR Dinámico con Marca de Tiempo (Rolling QR)
- En la PWA del cliente, el código QR no es una imagen estática fija.
- Contiene un token cifrado ligero que rota cada 60 segundos o incluye una marca visual de "reloj en vivo" (una barra de progreso animada que avanza segundo a segundo sobre la tarjeta).
- **Efecto disuasorio:** Si un cliente muestra una foto estática tomada de una captura de pantalla, el cajero notará que la barra de tiempo no se mueve.
- Para Google Wallet (donde el QR es estático por naturaleza del pase), la regla del *Cooldown en base de datos* es la que bloquea cualquier abuso.

### 2.3. Auditoría de Operaciones por Cajero
- Cada acción de `stamp_added` o `reward_redeemed` guarda en la base de datos:
  - `timestamp`: Fecha y milisegundo exacto.
  - `cashier_pin_id`: Identificador del empleado que tenía la sesión activa.
  - `ip_address`: Dirección IP de la terminal.
  - `device_user_agent`: Navegador o teléfono utilizado.
- El dueño del negocio puede ver en su Dashboard un reporte de anomalías:
  - *"Alerta: El cajero 02 otorgó 12 sellos en un lapso de 4 minutos el martes a las 10:00 PM."*
