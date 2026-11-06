# Modelo de Base de Datos y Entidades de VolumCards

Este documento especifica el modelo relacional (PostgreSQL) para soportar la arquitectura multi-inquilino (multi-tenant) de VolumCards.

---

## 1. Diagrama Entidad-Relación (ERD)

```
┌──────────────────┐           ┌──────────────────┐
│    merchants     │ 1       N │    locations     │
│ (Comercios/Admin)├───────────┤   (Sucursales /  │
└────────┬─────────┘           │    Geofences)    │
         │ 1                   └──────────────────┘
         │
         │ N
┌────────┴─────────┐           ┌──────────────────┐
│  pass_templates  │ 1       N │   reward_tiers   │
│(Plantilla Tarjeta├───────────┤ (Reglas de sellos│
└────────┬─────────┘           │  y premios)      │
         │ 1                   └──────────────────┘
         │
         │ N
┌────────┴─────────┐           ┌──────────────────┐
│  customer_passes │ 1       N │pass_transactions │
│ (Pase individual ├───────────┤ (Historial sellos│
│  instalado)      │           │  y canjes)       │
└──────────────────┘           └──────────────────┘
```

---

## 2. Definición de Tablas Principales

### 2.1. `merchants` (Comercios)
- `id` (UUID, Primary Key)
- `name` (VARCHAR): Nombre del negocio (ej. "Café Latte").
- `email` (VARCHAR, Unique): Correo del administrador.
- `password_hash` (VARCHAR): Contraseña encriptada (Argon2 / Bcrypt).
- `google_place_id` (VARCHAR): Identificador único de Google Maps para reseñas.
- `subscription_status` (VARCHAR): `trial`, `active`, `paused`.
- `created_at` (TIMESTAMP).

### 2.2. `locations` (Sucursales y Geofencing)
- `id` (UUID, Primary Key)
- `merchant_id` (UUID, Foreign Key -> merchants.id)
- `name` (VARCHAR): "Sucursal Centro", "Sucursal Plaza Norte".
- `latitude` (DECIMAL(10, 8)): Latitud para Apple/Google Wallet.
- `longitude` (DECIMAL(11, 8)): Longitud para Apple/Google Wallet.
- `relevant_text` (VARCHAR): Texto de la notificación en pantalla de bloqueo (ej. *"¡Pasa por tu café hoy!"*).
- `geofence_enabled` (BOOLEAN): Switch para activar/desactivar la alerta de proximidad.

### 2.3. `pass_templates` (Configuración de la Tarjeta)
- `id` (UUID, Primary Key)
- `merchant_id` (UUID, Foreign Key -> merchants.id)
- `pass_type` (ENUM): `stamps` (sellos), `points` (puntos acumulativos).
- `background_color` (VARCHAR): Código hexadecimal (ej. `#1a1a1a`).
- `label_color` (VARCHAR): Color de etiquetas.
- `foreground_color` (VARCHAR): Color de texto principal.
- `logo_url` (VARCHAR): Logotipo oficial.
- `icon_url` (VARCHAR): Ícono para notificaciones.
- `stamps_total` (INTEGER): Número de sellos para ganar el premio (ej. 8 o 10).
- `reward_description` (TEXT): Descripción del premio (ej. "1 Café Americano Gratis").
- `terms_and_conditions` (TEXT): Texto que va al reverso de la tarjeta.

### 2.4. `customer_passes` (Pases Individuales de Clientes)
- `id` (UUID, Primary Key)
- `pass_template_id` (UUID, Foreign Key -> pass_templates.id)
- `serial_number` (VARCHAR, Unique): Código único alfanumérico para el QR del pase.
- `customer_name` (VARCHAR, Nullable).
- `customer_phone` (VARCHAR, Nullable).
- `wallet_type` (ENUM): `apple_wallet`, `google_wallet`, `web`.
- `current_stamps` (INTEGER): Sellos actuales (ej. 3).
- `total_rewards_earned` (INTEGER): Cantidad histórica de premios canjeados.
- `apple_push_token` (VARCHAR, Nullable): Token de APNs para actualizaciones remotas.
- `apple_device_id` (VARCHAR, Nullable): ID del iPhone registrado ante Apple Web Service.
- `status` (ENUM): `active`, `suspended`, `deleted`.
- `last_visit_at` (TIMESTAMP).

### 2.5. `pass_transactions` (Historial de Sellos y Canjes)
- `id` (UUID, Primary Key)
- `customer_pass_id` (UUID, Foreign Key -> customer_passes.id)
- `location_id` (UUID, Foreign Key -> locations.id, Nullable)
- `cashier_user_id` (UUID, Nullable): Empleado que registró la operación.
- `type` (ENUM): `stamp_added`, `reward_redeemed`, `stamp_adjusted`.
- `stamps_delta` (INTEGER): +1, -8 (al canjear), etc.
- `created_at` (TIMESTAMP).
