-- ============================================================================
-- STAMPLY — ESQUEMA DE PRODUCCIÓN, RLS MULTI-TENANT Y RPCs ATÓMICAS (SUPABASE)
-- Ejecutar en Supabase SQL Editor (o pedir a Lovable aplicarlo).
-- Nota: No colocar en supabase/migrations/ manualmente si sincronizas con Lovable.
-- ============================================================================

-- 1. Extensiones requeridas para hash seguro de PINs
create extension if not exists pgcrypto;

-- 2. Columnas comerciales en tablas existentes (idempotente)
alter table if exists public.businesses
  add column if not exists owner_id uuid references auth.users(id),
  add column if not exists avg_ticket_mxn integer default 110,
  add column if not exists plan_id text default 'pro',
  add column if not exists subscription_status text default 'trialing',
  add column if not exists trial_ends_at timestamptz default (now() + interval '14 days');

alter table if exists public.customers
  add column if not exists birthday text,
  add column if not exists referred_by text;

alter table if exists public.transactions
  add column if not exists count integer default 1,
  add column if not exists ticket_amount numeric(10, 2),
  add column if not exists voided boolean default false;

-- 3. Tabla privada de cajeros (PINs hasheados, nunca públicos en logo_url)
create table if not exists public.business_staff (
  id text primary key,
  biz_id text not null references public.businesses(id) on delete cascade,
  name text not null,
  pin_hash text not null,
  role text not null default 'cashier' check (role in ('cashier', 'manager')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Tabla de suscripciones (adaptador intercambiable: Stripe, Mercado Pago, Conekta, Custom)
create table if not exists public.subscriptions (
  biz_id text primary key references public.businesses(id) on delete cascade,
  owner_id uuid references auth.users(id),
  plan_id text not null default 'pro' check (plan_id in ('free', 'pro', 'growth', 'agency')),
  interval text not null default 'monthly' check (interval in ('monthly', 'annual')),
  status text not null default 'trialing' check (status in ('trialing', 'active', 'past_due', 'canceled')),
  provider text not null default 'stripe' check (provider in ('stripe', 'mercadopago', 'conekta', 'custom')),
  external_customer_id text,
  external_subscription_id text,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

-- 5. Habilitar Row Level Security (RLS)
alter table public.businesses enable row level security;
alter table public.business_staff enable row level security;
alter table public.balances enable row level security;
alter table public.transactions enable row level security;
alter table public.subscriptions enable row level security;

-- Políticas de lectura pública mínima para /card (solo datos de vitrina, nunca PINs ni suscripciones)
drop policy if exists "public_read_businesses" on public.businesses;
create policy "public_read_businesses"
  on public.businesses for select
  using (true);

drop policy if exists "owner_manage_businesses" on public.businesses;
create policy "owner_manage_businesses"
  on public.businesses for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Staff y suscripciones: estrictamente privados para el propietario del negocio
drop policy if exists "owner_manage_staff" on public.business_staff;
create policy "owner_manage_staff"
  on public.business_staff for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_staff.biz_id and b.owner_id = auth.uid()
    )
  );

drop policy if exists "owner_manage_subscriptions" on public.subscriptions;
create policy "owner_manage_subscriptions"
  on public.subscriptions for all
  using (auth.uid() = owner_id);

-- 6. RPC atómica para sellar con cooldown server-side (evita auto-sellado desde consola)
create or replace function public.stamp_customer_atomic(
  p_biz_id text,
  p_customer_id text,
  p_count integer default 1,
  p_cashier text default 'Caja Principal',
  p_ticket_amount numeric default null
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_goal integer;
  v_stamps integer;
  v_redeemed integer;
  v_last_stamp_at bigint;
  v_now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  v_next_stamps integer;
  v_added integer;
begin
  select goal into v_goal from public.businesses where id = p_biz_id;
  if v_goal is null then
    return jsonb_build_object('ok', false, 'error', 'Comercio no encontrado');
  end if;

  select stamps, redeemed, last_stamp_at
    into v_stamps, v_redeemed, v_last_stamp_at
  from public.balances
  where id = p_biz_id || ':' || p_customer_id
  for update;

  v_stamps := coalesce(v_stamps, 0);
  v_redeemed := coalesce(v_redeemed, 0);
  v_last_stamp_at := coalesce(v_last_stamp_at, 0);

  if v_stamps >= v_goal then
    return jsonb_build_object('ok', false, 'reason', 'full');
  end if;

  if v_last_stamp_at > 0 and (v_now_ms - v_last_stamp_at) < 10000 then
    return jsonb_build_object('ok', false, 'reason', 'cooldown');
  end if;

  v_next_stamps := least(v_goal, v_stamps + greatest(1, p_count));
  v_added := v_next_stamps - v_stamps;

  insert into public.balances (id, biz_id, customer_id, stamps, redeemed, last_visit, last_stamp_at)
  values (p_biz_id || ':' || p_customer_id, p_biz_id, p_customer_id, v_next_stamps, v_redeemed, v_now_ms, v_now_ms)
  on conflict (id) do update
    set stamps = excluded.stamps,
        last_visit = excluded.last_visit,
        last_stamp_at = excluded.last_stamp_at;

  insert into public.transactions (id, biz_id, customer_id, kind, source, cashier, count, ticket_amount, at)
  values (v_now_ms::text || '-' || substr(md5(random()::text), 1, 5), p_biz_id, p_customer_id, 'stamp', 'pos', p_cashier, v_added, p_ticket_amount, v_now_ms);

  return jsonb_build_object('ok', true, 'stamps', v_next_stamps, 'added', v_added);
end;
$$;
