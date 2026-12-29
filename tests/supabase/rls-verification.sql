-- =============================================================================
-- VietSource Global — Supabase PostgreSQL RLS & Security Verification Harness
-- Run against a local/staging Supabase Postgres instance (psql or SQL Editor).
-- Rolls back all test rows inside a single transaction (zero data pollution).
-- =============================================================================

BEGIN;

-- Helper: simulate Supabase authenticated JWT claims
-- 1. Unverified user / anonymous must be denied private tables
SET LOCAL role = anon;
DO $$
DECLARE
  v_cnt integer;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.orders;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon read orders returned % rows', v_cnt;
  END IF;
  SELECT count(*) INTO v_cnt FROM public.organizations;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon read organizations returned % rows', v_cnt;
  END IF;
  SELECT count(*) INTO v_cnt FROM public.pilot_feedback;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon read pilot_feedback returned % rows', v_cnt;
  END IF;
  RAISE NOTICE 'PASS: anon denied private tables';
END $$;

-- 2. Former bootstrap email WITHOUT admins row must NOT be admin
RESET role;
SET LOCAL role = authenticated;
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001","email":"roarcoffee.vn@gmail.com","email_verified":true,"role":"authenticated"}';
DO $$
BEGIN
  IF public.is_bootstrapped_admin() OR public.is_admin() THEN
    RAISE EXCEPTION 'FAIL: former bootstrap email granted admin without admins row';
  END IF;
  RAISE NOTICE 'PASS: former bootstrap email denied implicit admin';
END $$;

-- 3. Non-admin self-escalation attempt on public.users MUST be stripped/denied
DO $$
DECLARE
  v_role text;
BEGIN
  INSERT INTO public.users (id, uid, email, display_name, role, app_env)
  VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','roarcoffee.vn@gmail.com','Former User','admin','demo');
  SELECT role INTO v_role FROM public.users WHERE uid = '00000000-0000-0000-0000-000000000001';
  IF v_role = 'admin' THEN
    RAISE EXCEPTION 'FAIL: self-escalation to admin succeeded';
  END IF;
  RAISE NOTICE 'PASS: self-escalation blocked (role=%)', v_role;
END $$;

-- 4. Atomic org + owner creation & cross-tenant isolation
DO $$
DECLARE
  v_org text;
  v_cnt integer;
BEGIN
  v_org := public.create_organization_with_owner('org_rls_a', 'Tenant A Corp', 'demo', '{"name":"Tenant A Corp"}'::jsonb);
  IF v_org <> 'org_rls_a' THEN
    RAISE EXCEPTION 'FAIL: unexpected org id %', v_org;
  END IF;

  -- Switch to Tenant B (different authenticated verified user)
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002","email":"buyer_b@pilot.test","email_verified":true,"role":"authenticated"}', true);
  SELECT count(*) INTO v_cnt FROM public.organizations WHERE id = 'org_rls_a';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: cross-tenant read leaked org_rls_a';
  END IF;
  RAISE NOTICE 'PASS: cross-tenant org isolation enforced';
END $$;

-- 5. Verified Super Admin (taminhnghia.com@gmail.com) succeeds
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000099","email":"taminhnghia.com@gmail.com","email_verified":true,"role":"authenticated"}';
DO $$
BEGIN
  IF NOT public.is_bootstrapped_admin() OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'FAIL: verified TIM super admin rejected';
  END IF;
  RAISE NOTICE 'PASS: verified taminhnghia.com@gmail.com recognized as Super Admin';
END $$;

-- 6. Unverified email claiming Super Admin MUST be rejected
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000098","email":"taminhnghia.com@gmail.com","email_verified":false,"role":"authenticated"}';
DO $$
BEGIN
  IF public.is_bootstrapped_admin() OR public.is_admin() THEN
    RAISE EXCEPTION 'FAIL: unverified super admin email accepted';
  END IF;
  RAISE NOTICE 'PASS: unverified email spoof rejected';
END $$;

-- 7. Revoked member loses org visibility
RESET role;
INSERT INTO public.organization_members (id, org_id, member_uid, email, role, status, app_env)
VALUES ('mem_rls_rev', 'org_rls_a', '00000000-0000-0000-0000-000000000003', 'revoked@pilot.test', 'member', 'revoked', 'demo');
SET LOCAL role = authenticated;
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003","email":"revoked@pilot.test","email_verified":true,"role":"authenticated"}';
DO $$
DECLARE
  v_cnt integer;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.organizations WHERE id = 'org_rls_a';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: revoked member could still read org_rls_a';
  END IF;
  RAISE NOTICE 'PASS: revoked member isolated';
END $$;

ROLLBACK;
