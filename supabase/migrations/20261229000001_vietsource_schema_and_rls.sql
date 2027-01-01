-- =============================================================================
-- VietSource Global — SMP15 PostgreSQL Schema, RLS, Atomic RPC & Storage Policies
-- Target: Supabase Free Tier (Singapore / ap-southeast-1)
-- Architecture: GitHub + Vercel + Supabase (Firebase retained for rollback only)
--
-- Security Invariants:
--   1. Default-deny Row Level Security (ENABLE + FORCE RLS) on ALL 42 tables.
--   2. Unique initial Super Admin: taminhnghia.com@gmail.com (email verified server-side).
--      Former bootstrap emails have NO implicit privilege without explicit admins row.
--   3. Self-escalation blocked: profile role column can never be set to 'admin' by users.
--   4. Demo vs Production strictly isolated via app_env ('demo' | 'production').
--   5. Production starts clean — this migration inserts ZERO demo records.
--   6. Commercial flags remain OFF (sandbox_disabled) — no live payment custody.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- 1. Security Helper Functions (SECURITY DEFINER, locked search_path)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.current_app_env()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT CASE
    WHEN lower(coalesce(current_setting('app.environment', true), '')) = 'production' THEN 'production'
    ELSE 'demo'
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_valid_id(val text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT val IS NOT NULL
    AND char_length(val) BETWEEN 1 AND 128
    AND val ~ '^[a-zA-Z0-9_\-]+$';
$$;

CREATE OR REPLACE FUNCTION public.current_uid_text()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT nullif(auth.uid()::text, '');
$$;

CREATE OR REPLACE FUNCTION public.is_verified_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    coalesce((auth.jwt() ->> 'email_verified')::boolean, false) = true
    OR EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
        AND u.email_confirmed_at IS NOT NULL
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.current_verified_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT CASE
    WHEN public.is_verified_user() THEN lower(coalesce(auth.jwt() ->> 'email', ''))
    ELSE ''
  END;
$$;

-- UNIQUE initial Super Admin (server-verified email only)
CREATE OR REPLACE FUNCTION public.is_bootstrapped_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_verified_user()
    AND lower(coalesce(auth.jwt() ->> 'email', '')) = 'taminhnghia.com@gmail.com';
$$;

-- =============================================================================
-- 2. Core Identity & Admin Tables
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.users (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  uid text NOT NULL UNIQUE CHECK (public.is_valid_id(uid)),
  email text NOT NULL DEFAULT '' CHECK (char_length(email) <= 180),
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 120),
  company_name text NOT NULL DEFAULT '' CHECK (char_length(company_name) <= 160),
  country text NOT NULL DEFAULT 'Vietnam' CHECK (char_length(country) <= 80),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 40),
  role text NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer', 'supplier_admin', 'admin')),
  supplier_id text NOT NULL DEFAULT '' CHECK (char_length(supplier_id) <= 128),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo', 'production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (id = uid)
);

CREATE TABLE IF NOT EXISTS public.admins (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  uid text NOT NULL UNIQUE CHECK (public.is_valid_id(uid)),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 180),
  granted_by text NOT NULL CHECK (public.is_valid_id(granted_by)),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (id = uid)
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_bootstrapped_admin()
    OR (
      public.is_verified_user()
      AND EXISTS (
        SELECT 1 FROM public.admins a
        WHERE a.uid = auth.uid()::text
      )
    );
$$;

-- Trigger preventing non-admins from self-escalating role or mutating identity
CREATE OR REPLACE FUNCTION public.guard_user_profile_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.is_admin() THEN
      NEW.role := CASE WHEN NEW.role = 'supplier_admin' THEN 'supplier_admin' ELSE 'buyer' END;
      NEW.uid := auth.uid()::text;
      NEW.id := auth.uid()::text;
      NEW.email := lower(coalesce(auth.jwt() ->> 'email', NEW.email));
    END IF;
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  IF NOT public.is_admin() THEN
    IF NEW.id IS DISTINCT FROM OLD.id OR NEW.uid IS DISTINCT FROM OLD.uid THEN
      RAISE EXCEPTION 'IDENTITY_IMMUTABLE: Cannot alter user uid';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'EMAIL_IMMUTABLE: Cannot alter verified user email';
    END IF;
    IF NEW.role = 'admin' AND OLD.role <> 'admin' THEN
      RAISE EXCEPTION 'ROLE_ESCALATION_DENIED: Cannot self-assign admin role';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_profile ON public.users;
CREATE TRIGGER trg_guard_user_profile
  BEFORE INSERT OR UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_profile_mutation();

-- =============================================================================
-- 3. Domain Tables (All 33 Top-Level + 9 Child Tables = 42 Tables)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.suppliers (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  owner_uid text NOT NULL CHECK (public.is_valid_id(owner_uid)),
  company_name text NOT NULL CHECK (char_length(company_name) BETWEEN 2 AND 160),
  province text NOT NULL CHECK (char_length(province) BETWEEN 2 AND 80),
  main_category text NOT NULL CHECK (main_category IN ('agri_coffee','wood_furniture','garment_textile','cnc_electronics','ceramics_craft','packaging_logistics')),
  status text NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification','verified','suspended')),
  tier text NOT NULL DEFAULT 'standard' CHECK (tier IN ('standard','verified_factory','gold_exporter')),
  membership_duration_months integer CHECK (membership_duration_months IS NULL OR membership_duration_months IN (3,6,12,24,36)),
  membership_expires_at text,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.supplier_staff (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  supplier_id text NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  owner_uid text NOT NULL CHECK (public.is_valid_id(owner_uid)),
  staff_email text NOT NULL CHECK (char_length(staff_email) BETWEEN 3 AND 180),
  department_role text NOT NULL CHECK (department_role IN ('sales_export','finance_escrow','warehouse_ops','store_manager')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  supplier_id text NOT NULL,
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 180),
  category text NOT NULL CHECK (category IN ('agri_coffee','wood_furniture','garment_textile','cnc_electronics','ceramics_craft','packaging_logistics')),
  channel text NOT NULL CHECK (channel IN ('b2b','retail','both')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','pending_review')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rfqs (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 180),
  category text NOT NULL CHECK (category IN ('agri_coffee','wood_furniture','garment_textile','cnc_electronics','ceramics_craft','packaging_logistics')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','awarded','closed')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rfq_quotes (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  rfq_id text NOT NULL REFERENCES public.rfqs(id) ON DELETE CASCADE,
  supplier_id text NOT NULL,
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','accepted','rejected')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  order_code text NOT NULL CHECK (char_length(order_code) BETWEEN 3 AND 40),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  supplier_id text NOT NULL,
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  status text NOT NULL CHECK (status IN ('pending_deposit','escrow_funded','in_production','shipped','completed','disputed','refunded')),
  escrow_status text NOT NULL CHECK (escrow_status IN ('awaiting_funds','partial_30_held','held_in_vault','released_to_supplier','dispute_hold','refunded_to_buyer')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.qc_inspections (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  order_id text NOT NULL,
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  supplier_id text NOT NULL,
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  status text NOT NULL CHECK (status IN ('booked','passed','action_required')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inquiries (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  supplier_id text NOT NULL,
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','replied','closed')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inquiry_messages (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  inquiry_id text NOT NULL REFERENCES public.inquiries(id) ON DELETE CASCADE,
  sender_uid text NOT NULL CHECK (public.is_valid_id(sender_uid)),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.factory_tours (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  supplier_id text NOT NULL,
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','confirmed','completed','cancelled')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.group_buys (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  creator_uid text NOT NULL CHECK (public.is_valid_id(creator_uid)),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','moq_reached','closed')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.dropship_listings (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  reseller_uid text NOT NULL CHECK (public.is_valid_id(reseller_uid)),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.credit_lines (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','suspended')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.supplier_watchlist (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  supplier_id text NOT NULL,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rfq_matches (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  rfq_id text NOT NULL,
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  status text NOT NULL DEFAULT 'pushed' CHECK (status IN ('pushed','viewed','quoted','dismissed')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reverse_auctions (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  status text NOT NULL DEFAULT 'live' CHECK (status IN ('live','awarded','closed')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reverse_auction_bids (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  auction_id text NOT NULL REFERENCES public.reverse_auctions(id) ON DELETE CASCADE,
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lcl_pools (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  creator_uid text NOT NULL CHECK (public.is_valid_id(creator_uid)),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','filling_fast','sealed')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lcl_bookings (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  pool_id text NOT NULL REFERENCES public.lcl_pools(id) ON DELETE CASCADE,
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_passports (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  issuer_uid text NOT NULL CHECK (public.is_valid_id(issuer_uid)),
  supplier_id text NOT NULL,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bonded_inventory (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  supplier_id text NOT NULL,
  status text NOT NULL DEFAULT 'in_stock' CHECK (status IN ('in_stock','low_stock','out_of_stock')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invoice_factorings (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  order_id text NOT NULL,
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','disbursed','settled','rejected')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.blanket_orders (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  status text NOT NULL DEFAULT 'active',
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.compliance_certs (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  supplier_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Trade Rooms + 3 Child Tables
CREATE TABLE IF NOT EXISTS public.trade_rooms (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  order_id text NOT NULL,
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  supplier_owner_uid text NOT NULL CHECK (public.is_valid_id(supplier_owner_uid)),
  stage text NOT NULL DEFAULT 'negotiation',
  financial_mode text NOT NULL DEFAULT 'sandbox_disabled' CHECK (financial_mode IN ('sandbox_disabled','live_provider')),
  revision_number integer NOT NULL DEFAULT 1,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trade_room_messages (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  room_id text NOT NULL REFERENCES public.trade_rooms(id) ON DELETE CASCADE,
  sender_uid text NOT NULL CHECK (public.is_valid_id(sender_uid)),
  idempotency_key text,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trade_room_quotes (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  room_id text NOT NULL REFERENCES public.trade_rooms(id) ON DELETE CASCADE,
  created_by_uid text NOT NULL CHECK (public.is_valid_id(created_by_uid)),
  payload_fingerprint text,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trade_room_audit_events (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  room_id text NOT NULL REFERENCES public.trade_rooms(id) ON DELETE CASCADE,
  actor_uid text NOT NULL CHECK (public.is_valid_id(actor_uid)),
  event_type text NOT NULL,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Services, Enterprise Organizations, Partners & Pilot Governance
CREATE TABLE IF NOT EXISTS public.service_listings (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  owner_uid text NOT NULL CHECK (public.is_valid_id(owner_uid)),
  verified_by_admin boolean NOT NULL DEFAULT false,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sourcing_requests (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  owner_uid text NOT NULL CHECK (public.is_valid_id(owner_uid)),
  request_kind text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','in_review','approved','rejected')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organizations (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  owner_uid text NOT NULL CHECK (public.is_valid_id(owner_uid)),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 160),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  member_uids text[] NOT NULL DEFAULT ARRAY[]::text[],
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  org_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  member_uid text,
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 180),
  role text NOT NULL CHECK (role IN ('owner','admin','procurement_lead','sales_export','finance_sandbox','qc_inspector','logistics_ops','compliance_officer','member','viewer')),
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','active','revoked')),
  accepted_at timestamptz,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, email)
);

CREATE TABLE IF NOT EXISTS public.procurement_requisitions (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  org_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  requester_uid text NOT NULL CHECK (public.is_valid_id(requester_uid)),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending_approval','approved','rejected','cancelled')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_orders (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  buyer_uid text NOT NULL CHECK (public.is_valid_id(buyer_uid)),
  provider_owner_uid text NOT NULL CHECK (public.is_valid_id(provider_owner_uid)),
  stage text NOT NULL DEFAULT 'requested',
  financial_mode text NOT NULL DEFAULT 'sandbox_disabled' CHECK (financial_mode = 'sandbox_disabled'),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.partners (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  owner_uid text NOT NULL CHECK (public.is_valid_id(owner_uid)),
  approval_status text NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','suspended')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.partner_referrals (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  partner_owner_uid text NOT NULL CHECK (public.is_valid_id(partner_owner_uid)),
  referred_owner_uid text NOT NULL CHECK (public.is_valid_id(referred_owner_uid)),
  dedupe_key text NOT NULL,
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (partner_owner_uid <> referred_owner_uid)
);

CREATE TABLE IF NOT EXISTS public.commission_ledger (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  partner_owner_uid text NOT NULL CHECK (public.is_valid_id(partner_owner_uid)),
  payout_mode text NOT NULL DEFAULT 'sandbox_disabled' CHECK (payout_mode = 'sandbox_disabled'),
  status text NOT NULL DEFAULT 'pending_sandbox' CHECK (status IN ('pending_sandbox','approved_sandbox','reversed','disputed')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.import_batches (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  org_id text NOT NULL,
  owner_uid text NOT NULL CHECK (public.is_valid_id(owner_uid)),
  status text NOT NULL DEFAULT 'committed',
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pilot_feedback (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  reporter_uid text NOT NULL CHECK (public.is_valid_id(reporter_uid)),
  org_id text NOT NULL DEFAULT 'personal',
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','triaged','reviewed','resolved','closed')),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pilot_cohorts (
  id text PRIMARY KEY CHECK (public.is_valid_id(id)),
  authorized_admin_uid text NOT NULL CHECK (public.is_valid_id(authorized_admin_uid)),
  app_env text NOT NULL DEFAULT 'demo' CHECK (app_env IN ('demo','production')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  joined_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =============================================================================
-- 4. Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_suppliers_owner ON public.suppliers(owner_uid, app_env);
CREATE INDEX IF NOT EXISTS idx_products_supplier ON public.products(supplier_id, app_env);
CREATE INDEX IF NOT EXISTS idx_rfqs_created ON public.rfqs(created_at DESC, app_env);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON public.orders(buyer_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_supplier ON public.orders(supplier_owner_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_org_members_org ON public.organization_members(org_id, status);
CREATE INDEX IF NOT EXISTS idx_org_members_uid ON public.organization_members(member_uid) WHERE member_uid IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orgs_member_uids ON public.organizations USING GIN (member_uids);
CREATE INDEX IF NOT EXISTS idx_req_org ON public.procurement_requisitions(org_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_room_msgs ON public.trade_room_messages(room_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pilot_feedback_reporter ON public.pilot_feedback(reporter_uid, created_at DESC);

-- =============================================================================
-- 5. Organization Membership Helpers & Atomic Transaction RPCs
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_org_owner(p_org_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_verified_user()
    AND EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = p_org_id AND o.owner_uid = auth.uid()::text
    );
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(p_org_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_verified_user()
    AND (
      public.is_org_owner(p_org_id)
      OR EXISTS (
        SELECT 1 FROM public.organization_members m
        WHERE m.org_id = p_org_id
          AND m.member_uid = auth.uid()::text
          AND m.status = 'active'
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.is_trade_room_party(p_room_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_admin() OR (
    public.is_verified_user()
    AND EXISTS (
      SELECT 1 FROM public.trade_rooms r
      WHERE r.id = p_room_id
        AND (r.buyer_uid = auth.uid()::text OR r.supplier_owner_uid = auth.uid()::text)
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.create_organization_with_owner(
  p_id text,
  p_name text,
  p_app_env text,
  p_data jsonb
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid text := auth.uid()::text;
  v_email text := public.current_verified_email();
BEGIN
  IF NOT public.is_verified_user() OR v_uid IS NULL OR char_length(v_email) < 5 THEN
    RAISE EXCEPTION 'ORG_OWNER_EMAIL_REQUIRED: Verified email required';
  END IF;
  IF NOT public.is_valid_id(p_id) THEN
    RAISE EXCEPTION 'INVALID_ORG_ID';
  END IF;

  INSERT INTO public.organizations (id, owner_uid, name, status, member_uids, app_env, data)
  VALUES (p_id, v_uid, left(trim(p_name), 160), 'active', ARRAY[v_uid], CASE WHEN p_app_env = 'production' THEN 'production' ELSE 'demo' END, coalesce(p_data, '{}'::jsonb));

  INSERT INTO public.organization_members (id, org_id, member_uid, email, role, status, accepted_at, app_env, data)
  VALUES (
    v_uid,
    p_id,
    v_uid,
    v_email,
    'owner',
    'active',
    now(),
    CASE WHEN p_app_env = 'production' THEN 'production' ELSE 'demo' END,
    jsonb_build_object('email', v_email, 'role', 'owner', 'status', 'active', 'memberUid', v_uid)
  );

  RETURN p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.accept_org_invite(
  p_org_id text,
  p_member_id text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid text := auth.uid()::text;
  v_email text := public.current_verified_email();
  v_updated integer;
BEGIN
  IF NOT public.is_verified_user() OR v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED';
  END IF;

  UPDATE public.organization_members
  SET status = 'active',
      member_uid = v_uid,
      accepted_at = now(),
      updated_at = now(),
      data = data || jsonb_build_object('status', 'active', 'memberUid', v_uid)
  WHERE id = p_member_id
    AND org_id = p_org_id
    AND lower(email) = v_email
    AND status = 'invited';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated = 0 THEN
    RAISE EXCEPTION 'INVITE_NOT_FOUND_OR_EMAIL_MISMATCH';
  END IF;

  UPDATE public.organizations
  SET member_uids = array_append(array_remove(member_uids, v_uid), v_uid),
      updated_at = now()
  WHERE id = p_org_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_org_member(
  p_org_id text,
  p_member_id text,
  p_member_uid text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT (public.is_org_owner(p_org_id) OR public.is_admin()) THEN
    RAISE EXCEPTION 'FORBIDDEN_ONLY_ORG_OWNER';
  END IF;

  UPDATE public.organization_members
  SET status = 'revoked',
      updated_at = now(),
      data = data || jsonb_build_object('status', 'revoked')
  WHERE id = p_member_id
    AND org_id = p_org_id
    AND role <> 'owner';

  IF p_member_uid IS NOT NULL AND p_member_uid <> '' THEN
    UPDATE public.organizations
    SET member_uids = array_remove(member_uids, p_member_uid),
        updated_at = now()
    WHERE id = p_org_id AND owner_uid <> p_member_uid;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_trade_room(
  p_room_id text,
  p_order_id text,
  p_buyer_uid text,
  p_supplier_owner_uid text,
  p_stage text,
  p_app_env text,
  p_data jsonb
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid text := auth.uid()::text;
  v_env text := CASE WHEN p_app_env = 'production' THEN 'production' ELSE 'demo' END;
  v_inserted integer;
BEGIN
  IF NOT (public.is_admin() OR (public.is_verified_user() AND (v_uid = p_buyer_uid OR v_uid = p_supplier_owner_uid))) THEN
    RAISE EXCEPTION 'FORBIDDEN_TRADE_ROOM_CREATE';
  END IF;

  INSERT INTO public.trade_rooms (id, order_id, buyer_uid, supplier_owner_uid, stage, financial_mode, revision_number, app_env, data)
  VALUES (p_room_id, p_order_id, p_buyer_uid, p_supplier_owner_uid, p_stage, 'sandbox_disabled', 1, v_env, coalesce(p_data, '{}'::jsonb))
  ON CONFLICT (id) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 1 THEN
    INSERT INTO public.trade_room_audit_events (id, room_id, actor_uid, event_type, app_env, data)
    VALUES (
      'ev_init_' || left(p_order_id, 80),
      p_room_id,
      v_uid,
      'room_initialized',
      v_env,
      jsonb_build_object('actorUid', v_uid, 'eventType', 'room_initialized', 'summary', 'Trade Room initialized (sandbox_disabled)')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN true;
  END IF;
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.place_reverse_auction_bid(
  p_auction_id text,
  p_bid_id text,
  p_supplier_id text,
  p_supplier_name text,
  p_bid_price_usd numeric,
  p_lead_time_days integer,
  p_notes text,
  p_app_env text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid text := auth.uid()::text;
  v_env text := CASE WHEN p_app_env = 'production' THEN 'production' ELSE 'demo' END;
  v_auction public.reverse_auctions%ROWTYPE;
  v_current_best numeric;
  v_bid_count integer;
  v_bid_data jsonb;
BEGIN
  IF NOT public.is_verified_user() THEN
    RAISE EXCEPTION 'FORBIDDEN_UNVERIFIED_USER';
  END IF;
  IF NOT public.is_valid_id(p_auction_id) OR NOT public.is_valid_id(p_bid_id) THEN
    RAISE EXCEPTION 'INVALID_ID';
  END IF;

  SELECT * INTO v_auction
  FROM public.reverse_auctions
  WHERE id = p_auction_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'AUCTION_NOT_FOUND';
  END IF;
  IF v_auction.status <> 'live' THEN
    RAISE EXCEPTION 'AUCTION_NOT_LIVE';
  END IF;

  v_current_best := coalesce((v_auction.data->>'currentBestUsd')::numeric, 0);
  IF p_bid_price_usd <= 0 OR (v_current_best > 0 AND p_bid_price_usd >= v_current_best) THEN
    RAISE EXCEPTION 'BID_PRICE_MUST_BE_LOWER';
  END IF;

  v_bid_count := coalesce((v_auction.data->>'bidCount')::integer, 0) + 1;
  v_bid_data := jsonb_build_object(
    'id', p_bid_id,
    'auctionId', p_auction_id,
    'supplierId', p_supplier_id,
    'supplierOwnerUid', v_uid,
    'supplierName', left(coalesce(p_supplier_name, ''), 160),
    'bidPriceUsd', round(p_bid_price_usd, 2),
    'leadTimeDays', greatest(1, least(365, coalesce(p_lead_time_days, 14))),
    'notes', left(coalesce(p_notes, ''), 300)
  );

  INSERT INTO public.reverse_auction_bids (id, auction_id, supplier_owner_uid, app_env, data)
  VALUES (p_bid_id, p_auction_id, v_uid, v_env, v_bid_data);

  UPDATE public.reverse_auctions
  SET
    data = coalesce(data, '{}'::jsonb) || jsonb_build_object(
      'currentBestUsd', round(p_bid_price_usd, 2),
      'leadingSupplierId', p_supplier_id,
      'leadingSupplierOwnerUid', v_uid,
      'leadingSupplierName', left(coalesce(p_supplier_name, ''), 160),
      'bidCount', v_bid_count
    ),
    updated_at = now()
  WHERE id = p_auction_id;

  RETURN v_bid_data;
END;
$$;

CREATE OR REPLACE FUNCTION public.book_lcl_slot(
  p_pool_id text,
  p_booking_id text,
  p_buyer_name text,
  p_cargo_summary text,
  p_hs_code text,
  p_cbm numeric,
  p_app_env text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid text := auth.uid()::text;
  v_env text := CASE WHEN p_app_env = 'production' THEN 'production' ELSE 'demo' END;
  v_pool public.lcl_pools%ROWTYPE;
  v_capacity numeric;
  v_booked numeric;
  v_solo_rate numeric;
  v_shared_rate numeric;
  v_participants integer;
  v_cbm numeric;
  v_next_booked numeric;
  v_fill_ratio numeric;
  v_discount numeric;
  v_next_shared numeric;
  v_next_status text;
  v_booking_data jsonb;
BEGIN
  IF NOT public.is_verified_user() THEN
    RAISE EXCEPTION 'FORBIDDEN_UNVERIFIED_USER';
  END IF;
  IF NOT public.is_valid_id(p_pool_id) OR NOT public.is_valid_id(p_booking_id) THEN
    RAISE EXCEPTION 'INVALID_ID';
  END IF;

  SELECT * INTO v_pool
  FROM public.lcl_pools
  WHERE id = p_pool_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'LCL_POOL_NOT_FOUND';
  END IF;
  IF v_pool.status = 'sealed' THEN
    RAISE EXCEPTION 'LCL_POOL_SEALED';
  END IF;

  v_capacity := coalesce((v_pool.data->>'capacityCbm')::numeric, 28);
  v_booked := coalesce((v_pool.data->>'bookedCbm')::numeric, 0);
  v_solo_rate := coalesce((v_pool.data->>'soloRatePerCbmUsd')::numeric, 140);
  v_shared_rate := coalesce((v_pool.data->>'sharedRatePerCbmUsd')::numeric, v_solo_rate * 0.68);
  v_participants := coalesce((v_pool.data->>'participantCount')::integer, 1);

  v_cbm := round(greatest(0.5, coalesce(p_cbm, 1)), 2);
  IF v_booked + v_cbm > v_capacity THEN
    RAISE EXCEPTION 'LCL_INSUFFICIENT_CAPACITY';
  END IF;

  v_next_booked := round(v_booked + v_cbm, 2);
  v_fill_ratio := v_next_booked / nullif(v_capacity, 0);
  v_discount := CASE
    WHEN v_fill_ratio >= 0.8 THEN 0.58
    WHEN v_fill_ratio >= 0.55 THEN 0.63
    ELSE 0.68
  END;
  v_next_shared := round(least(v_shared_rate, v_solo_rate * v_discount), 2);
  v_next_status := CASE
    WHEN v_next_booked >= v_capacity - 0.5 THEN 'sealed'
    WHEN v_fill_ratio >= 0.7 THEN 'filling_fast'
    ELSE 'open'
  END;

  v_booking_data := jsonb_build_object(
    'id', p_booking_id,
    'poolId', p_pool_id,
    'buyerUid', v_uid,
    'buyerName', left(coalesce(p_buyer_name, 'Doanh nghiệp nhập khẩu'), 120),
    'cargoSummary', left(coalesce(p_cargo_summary, ''), 200),
    'hsCode', left(coalesce(p_hs_code, '0901.11'), 24),
    'cbm', v_cbm,
    'estimatedFreightUsd', round(v_cbm * v_next_shared, 2)
  );

  INSERT INTO public.lcl_bookings (id, pool_id, buyer_uid, app_env, data)
  VALUES (p_booking_id, p_pool_id, v_uid, v_env, v_booking_data);

  UPDATE public.lcl_pools
  SET
    status = v_next_status,
    data = coalesce(data, '{}'::jsonb) || jsonb_build_object(
      'bookedCbm', v_next_booked,
      'participantCount', v_participants + 1,
      'sharedRatePerCbmUsd', v_next_shared,
      'status', v_next_status
    ),
    updated_at = now()
  WHERE id = p_pool_id;

  RETURN v_booking_data;
END;
$$;

REVOKE ALL ON FUNCTION public.place_reverse_auction_bid(text, text, text, text, numeric, integer, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_reverse_auction_bid(text, text, text, text, numeric, integer, text, text) TO authenticated;
REVOKE ALL ON FUNCTION public.book_lcl_slot(text, text, text, text, text, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.book_lcl_slot(text, text, text, text, text, numeric, text) TO authenticated;

-- =============================================================================
-- 6. Enable & Force Row Level Security (ALL 42 Tables)
-- =============================================================================

DO $$
DECLARE
  t text;
  all_tables text[] := ARRAY[
    'users','admins','suppliers','supplier_staff','products','rfqs','rfq_quotes',
    'orders','qc_inspections','inquiries','inquiry_messages','factory_tours',
    'group_buys','dropship_listings','credit_lines','supplier_watchlist','rfq_matches',
    'reverse_auctions','reverse_auction_bids','lcl_pools','lcl_bookings',
    'product_passports','bonded_inventory','invoice_factorings','blanket_orders',
    'compliance_certs','trade_rooms','trade_room_messages','trade_room_quotes',
    'trade_room_audit_events','service_listings','sourcing_requests','organizations',
    'organization_members','procurement_requisitions','service_orders','partners',
    'partner_referrals','commission_ledger','import_batches','pilot_feedback','pilot_cohorts'
  ];
BEGIN
  FOREACH t IN ARRAY all_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- users
CREATE POLICY users_select ON public.users FOR SELECT USING (uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY users_insert ON public.users FOR INSERT WITH CHECK (public.is_verified_user() AND uid = public.current_uid_text() AND (role <> 'admin' OR public.is_admin()));
CREATE POLICY users_update ON public.users FOR UPDATE USING (uid = public.current_uid_text() OR public.is_admin()) WITH CHECK ((uid = public.current_uid_text() AND role <> 'admin') OR public.is_admin());
CREATE POLICY users_delete ON public.users FOR DELETE USING (public.is_admin());

-- admins (read own grant only; write strictly by admin / bootstrapped admin)
CREATE POLICY admins_select ON public.admins FOR SELECT USING (uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY admins_insert ON public.admins FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY admins_update ON public.admins FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY admins_delete ON public.admins FOR DELETE USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.guard_supplier_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.status IS DISTINCT FROM OLD.status OR NEW.tier IS DISTINCT FROM OLD.tier THEN
      RAISE EXCEPTION 'VERIFICATION_FORBIDDEN: Only admin can change supplier status or tier';
    END IF;
    IF NEW.owner_uid IS DISTINCT FROM OLD.owner_uid THEN
      RAISE EXCEPTION 'OWNER_IMMUTABLE: Cannot transfer supplier ownership';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_supplier_verification ON public.suppliers;
CREATE TRIGGER trg_guard_supplier_verification
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.guard_supplier_verification();

-- suppliers & supplier_staff
CREATE POLICY suppliers_select ON public.suppliers FOR SELECT USING (status = 'verified' OR owner_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY suppliers_insert ON public.suppliers FOR INSERT WITH CHECK (public.is_verified_user() AND owner_uid = public.current_uid_text() AND (status = 'pending_verification' OR public.is_admin()));
CREATE POLICY suppliers_update ON public.suppliers FOR UPDATE USING (owner_uid = public.current_uid_text() OR public.is_admin()) WITH CHECK ((owner_uid = public.current_uid_text()) OR public.is_admin());
CREATE POLICY suppliers_delete ON public.suppliers FOR DELETE USING (public.is_admin());

CREATE POLICY supplier_staff_all ON public.supplier_staff FOR ALL USING (owner_uid = public.current_uid_text() OR public.is_admin()) WITH CHECK (public.is_verified_user() AND (owner_uid = public.current_uid_text() OR public.is_admin()));

-- public catalog tables (public read, owner/admin write)
CREATE POLICY products_select ON public.products FOR SELECT USING (status = 'active' OR supplier_owner_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY products_write ON public.products FOR INSERT WITH CHECK (public.is_verified_user() AND supplier_owner_uid = public.current_uid_text());
CREATE POLICY products_update ON public.products FOR UPDATE USING (supplier_owner_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY products_delete ON public.products FOR DELETE USING (supplier_owner_uid = public.current_uid_text() OR public.is_admin());

CREATE POLICY rfqs_select ON public.rfqs FOR SELECT USING (status = 'open' OR buyer_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY rfqs_insert ON public.rfqs FOR INSERT WITH CHECK (public.is_verified_user() AND buyer_uid = public.current_uid_text());
CREATE POLICY rfqs_update ON public.rfqs FOR UPDATE USING (buyer_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY rfqs_delete ON public.rfqs FOR DELETE USING (buyer_uid = public.current_uid_text() OR public.is_admin());

CREATE POLICY rfq_quotes_select ON public.rfq_quotes FOR SELECT USING (
  supplier_owner_uid = public.current_uid_text() OR public.is_admin()
  OR EXISTS (SELECT 1 FROM public.rfqs r WHERE r.id = rfq_id AND r.buyer_uid = public.current_uid_text())
);
CREATE POLICY rfq_quotes_insert ON public.rfq_quotes FOR INSERT WITH CHECK (public.is_verified_user() AND supplier_owner_uid = public.current_uid_text());
CREATE POLICY rfq_quotes_update ON public.rfq_quotes FOR UPDATE USING (
  supplier_owner_uid = public.current_uid_text() OR public.is_admin()
  OR EXISTS (SELECT 1 FROM public.rfqs r WHERE r.id = rfq_id AND r.buyer_uid = public.current_uid_text())
);

-- bilateral party-scoped trade tables
CREATE POLICY orders_party ON public.orders FOR ALL
  USING (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY qc_party ON public.qc_inspections FOR ALL
  USING (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY inquiries_party ON public.inquiries FOR ALL
  USING (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY inquiry_messages_party ON public.inquiry_messages FOR ALL
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.inquiries i
      WHERE i.id = inquiry_id AND (i.buyer_uid = public.current_uid_text() OR i.supplier_owner_uid = public.current_uid_text())
    )
  )
  WITH CHECK (
    public.is_verified_user()
    AND sender_uid = public.current_uid_text()
    AND (
      public.is_admin() OR EXISTS (
        SELECT 1 FROM public.inquiries i
        WHERE i.id = inquiry_id AND (i.buyer_uid = public.current_uid_text() OR i.supplier_owner_uid = public.current_uid_text())
      )
    )
  );

CREATE POLICY factory_tours_party ON public.factory_tours FOR ALL
  USING (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY group_buys_select ON public.group_buys FOR SELECT USING (status IN ('open', 'moq_reached') OR creator_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY group_buys_write ON public.group_buys FOR INSERT WITH CHECK (public.is_verified_user() AND creator_uid = public.current_uid_text());
CREATE POLICY group_buys_update ON public.group_buys FOR UPDATE USING (creator_uid = public.current_uid_text() OR public.is_admin());

CREATE POLICY dropship_owner ON public.dropship_listings FOR ALL
  USING (reseller_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (reseller_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY credit_lines_party ON public.credit_lines FOR SELECT USING (buyer_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY credit_lines_insert ON public.credit_lines FOR INSERT WITH CHECK (public.is_verified_user() AND buyer_uid = public.current_uid_text() AND status = 'pending');
CREATE POLICY credit_lines_update ON public.credit_lines FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY watchlist_owner ON public.supplier_watchlist FOR ALL
  USING (buyer_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (buyer_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY rfq_matches_party ON public.rfq_matches FOR ALL
  USING (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY auctions_select ON public.reverse_auctions FOR SELECT USING (true);
CREATE POLICY auctions_write ON public.reverse_auctions FOR INSERT WITH CHECK (public.is_verified_user() AND buyer_uid = public.current_uid_text());
CREATE POLICY auctions_update ON public.reverse_auctions FOR UPDATE USING (buyer_uid = public.current_uid_text() OR public.is_admin());

CREATE POLICY auction_bids_select ON public.reverse_auction_bids FOR SELECT USING (public.is_verified_user());
CREATE POLICY auction_bids_insert ON public.reverse_auction_bids FOR INSERT WITH CHECK (public.is_verified_user() AND supplier_owner_uid = public.current_uid_text());

CREATE POLICY lcl_pools_select ON public.lcl_pools FOR SELECT USING (true);
CREATE POLICY lcl_pools_write ON public.lcl_pools FOR INSERT WITH CHECK (public.is_verified_user() AND creator_uid = public.current_uid_text());
CREATE POLICY lcl_pools_update ON public.lcl_pools FOR UPDATE USING (creator_uid = public.current_uid_text() OR public.is_admin());

CREATE POLICY lcl_bookings_party ON public.lcl_bookings FOR ALL
  USING (buyer_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND buyer_uid = public.current_uid_text());

CREATE POLICY passports_select ON public.product_passports FOR SELECT USING (true);
CREATE POLICY passports_write ON public.product_passports FOR INSERT WITH CHECK (public.is_verified_user() AND issuer_uid = public.current_uid_text());
CREATE POLICY passports_update ON public.product_passports FOR UPDATE USING (issuer_uid = public.current_uid_text() OR public.is_admin());

CREATE POLICY bonded_select ON public.bonded_inventory FOR SELECT USING (true);
CREATE POLICY bonded_write ON public.bonded_inventory FOR ALL
  USING (supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY factoring_select ON public.invoice_factorings FOR SELECT USING (supplier_owner_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY factoring_insert ON public.invoice_factorings FOR INSERT WITH CHECK (public.is_verified_user() AND supplier_owner_uid = public.current_uid_text() AND status = 'pending');
CREATE POLICY factoring_update ON public.invoice_factorings FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY blanket_party ON public.blanket_orders FOR ALL
  USING (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY certs_select ON public.compliance_certs FOR SELECT USING (supplier_owner_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY certs_write ON public.compliance_certs FOR ALL
  USING (supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

-- Trade rooms & children
CREATE POLICY trade_rooms_party ON public.trade_rooms FOR ALL
  USING (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (buyer_uid = public.current_uid_text() OR supplier_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY trade_room_msgs_party ON public.trade_room_messages FOR ALL
  USING (public.is_trade_room_party(room_id))
  WITH CHECK (public.is_verified_user() AND sender_uid = public.current_uid_text() AND public.is_trade_room_party(room_id));

CREATE POLICY trade_room_quotes_party ON public.trade_room_quotes FOR ALL
  USING (public.is_trade_room_party(room_id))
  WITH CHECK (public.is_verified_user() AND created_by_uid = public.current_uid_text() AND public.is_trade_room_party(room_id));

CREATE POLICY trade_room_audits_party ON public.trade_room_audit_events FOR SELECT USING (public.is_trade_room_party(room_id));
CREATE POLICY trade_room_audits_insert ON public.trade_room_audit_events FOR INSERT WITH CHECK (public.is_verified_user() AND actor_uid = public.current_uid_text() AND public.is_trade_room_party(room_id));

-- Services, Enterprise Orgs, Partners, Imports, Pilot Governance
CREATE POLICY service_listings_select ON public.service_listings FOR SELECT USING (true);
CREATE POLICY service_listings_insert ON public.service_listings FOR INSERT WITH CHECK (public.is_verified_user() AND owner_uid = public.current_uid_text() AND (verified_by_admin = false OR public.is_admin()));
CREATE POLICY service_listings_update ON public.service_listings FOR UPDATE USING (owner_uid = public.current_uid_text() OR public.is_admin()) WITH CHECK ((owner_uid = public.current_uid_text() AND verified_by_admin = false) OR public.is_admin());

CREATE POLICY sourcing_requests_owner ON public.sourcing_requests FOR ALL
  USING (owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (owner_uid = public.current_uid_text() OR public.is_admin()));

-- Organizations (strict cross-tenant isolation)
CREATE POLICY orgs_select ON public.organizations FOR SELECT USING (public.is_org_member(id) OR public.is_admin());
CREATE POLICY orgs_insert ON public.organizations FOR INSERT WITH CHECK (public.is_verified_user() AND owner_uid = public.current_uid_text());
CREATE POLICY orgs_update ON public.organizations FOR UPDATE USING (public.is_org_owner(id) OR public.is_admin()) WITH CHECK (public.is_org_owner(id) OR public.is_admin());
CREATE POLICY orgs_delete ON public.organizations FOR DELETE USING (public.is_admin());

CREATE POLICY org_members_select ON public.organization_members FOR SELECT USING (
  public.is_org_member(org_id)
  OR public.is_admin()
  OR (public.is_verified_user() AND lower(email) = public.current_verified_email() AND status = 'invited')
);
CREATE POLICY org_members_insert ON public.organization_members FOR INSERT WITH CHECK (public.is_org_owner(org_id) OR public.is_admin());
CREATE POLICY org_members_update ON public.organization_members FOR UPDATE USING (
  public.is_org_owner(org_id)
  OR public.is_admin()
  OR (public.is_verified_user() AND lower(email) = public.current_verified_email() AND status = 'invited')
) WITH CHECK (
  public.is_org_owner(org_id)
  OR public.is_admin()
  OR (
    public.is_verified_user()
    AND lower(email) = public.current_verified_email()
    AND member_uid = public.current_uid_text()
    AND status = 'active'
    AND role <> 'owner'
  )
);

CREATE POLICY reqs_select ON public.procurement_requisitions FOR SELECT USING (public.is_org_member(org_id) OR requester_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY reqs_insert ON public.procurement_requisitions FOR INSERT WITH CHECK (public.is_verified_user() AND requester_uid = public.current_uid_text() AND public.is_org_member(org_id));
CREATE POLICY reqs_update ON public.procurement_requisitions FOR UPDATE USING (public.is_org_member(org_id) OR public.is_admin());

CREATE POLICY service_orders_party ON public.service_orders FOR ALL
  USING (buyer_uid = public.current_uid_text() OR provider_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND financial_mode = 'sandbox_disabled' AND (buyer_uid = public.current_uid_text() OR provider_owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY partners_select ON public.partners FOR SELECT USING (owner_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY partners_insert ON public.partners FOR INSERT WITH CHECK (public.is_verified_user() AND owner_uid = public.current_uid_text() AND approval_status = 'pending');
CREATE POLICY partners_update ON public.partners FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY referrals_party ON public.partner_referrals FOR ALL
  USING (partner_owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND partner_owner_uid = public.current_uid_text() AND partner_owner_uid <> referred_owner_uid);

CREATE POLICY commission_select ON public.commission_ledger FOR SELECT USING (partner_owner_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY commission_admin ON public.commission_ledger FOR INSERT WITH CHECK (public.is_admin() AND payout_mode = 'sandbox_disabled');
CREATE POLICY commission_update ON public.commission_ledger FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin() AND payout_mode = 'sandbox_disabled');

CREATE POLICY import_batches_owner ON public.import_batches FOR ALL
  USING (owner_uid = public.current_uid_text() OR public.is_admin())
  WITH CHECK (public.is_verified_user() AND (owner_uid = public.current_uid_text() OR public.is_admin()));

CREATE POLICY pilot_feedback_select ON public.pilot_feedback FOR SELECT USING (reporter_uid = public.current_uid_text() OR public.is_admin());
CREATE POLICY pilot_feedback_insert ON public.pilot_feedback FOR INSERT WITH CHECK (public.is_verified_user() AND reporter_uid = public.current_uid_text() AND status = 'submitted');
CREATE POLICY pilot_feedback_update ON public.pilot_feedback FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY pilot_cohorts_admin ON public.pilot_cohorts FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- =============================================================================
-- 7. Supabase Storage Buckets & Policies
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('public-catalog', 'public-catalog', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/svg+xml']),
  ('trade-documents', 'trade-documents', false, 10485760, ARRAY['application/pdf','image/jpeg','image/png','text/csv']),
  ('compliance-vault', 'compliance-vault', false, 10485760, ARRAY['application/pdf','image/jpeg','image/png'])
ON CONFLICT (id) DO NOTHING;

-- public-catalog: anyone reads; authenticated owners upload strictly under /{auth.uid()}/
CREATE POLICY storage_catalog_read ON storage.objects FOR SELECT USING (bucket_id = 'public-catalog');
CREATE POLICY storage_catalog_write ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'public-catalog' AND public.is_verified_user() AND (storage.foldername(name))[1] = auth.uid()::text
);
CREATE POLICY storage_catalog_delete ON storage.objects FOR DELETE USING (
  bucket_id = 'public-catalog' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
);

-- trade-documents (private): owner folder or admin only
CREATE POLICY storage_trade_docs_read ON storage.objects FOR SELECT USING (
  bucket_id = 'trade-documents' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
);
CREATE POLICY storage_trade_docs_write ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'trade-documents' AND public.is_verified_user() AND (storage.foldername(name))[1] = auth.uid()::text
);
CREATE POLICY storage_trade_docs_delete ON storage.objects FOR DELETE USING (
  bucket_id = 'trade-documents' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
);

-- compliance-vault (private): owner folder or admin only
CREATE POLICY storage_compliance_read ON storage.objects FOR SELECT USING (
  bucket_id = 'compliance-vault' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
);
CREATE POLICY storage_compliance_write ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'compliance-vault' AND public.is_verified_user() AND (storage.foldername(name))[1] = auth.uid()::text
);
CREATE POLICY storage_compliance_delete ON storage.objects FOR DELETE USING (
  bucket_id = 'compliance-vault' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
);
