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
  SELECT count(*) INTO v_cnt FROM public.users;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon read users returned % rows', v_cnt;
  END IF;
  SELECT count(*) INTO v_cnt FROM public.partners;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon read partners returned % rows', v_cnt;
  END IF;
  SELECT count(*) INTO v_cnt FROM public.commission_ledger;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon read commission_ledger returned % rows', v_cnt;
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

-- 3. Non-admin self-escalation attempt on public.users (INSERT & UPDATE) MUST be blocked
DO $$
DECLARE
  v_role text;
  v_blocked boolean := false;
BEGIN
  INSERT INTO public.users (id, uid, email, display_name, role, app_env)
  VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','roarcoffee.vn@gmail.com','Former User','admin','demo');
  SELECT role INTO v_role FROM public.users WHERE uid = '00000000-0000-0000-0000-000000000001';
  IF v_role = 'admin' THEN
    RAISE EXCEPTION 'FAIL: INSERT self-escalation to admin succeeded';
  END IF;

  BEGIN
    UPDATE public.users SET role = 'admin' WHERE uid = '00000000-0000-0000-0000-000000000001';
  EXCEPTION WHEN OTHERS THEN
    v_blocked := true;
  END;
  SELECT role INTO v_role FROM public.users WHERE uid = '00000000-0000-0000-0000-000000000001';
  IF v_role = 'admin' THEN
    RAISE EXCEPTION 'FAIL: UPDATE self-escalation to admin succeeded';
  END IF;
  RAISE NOTICE 'PASS: INSERT & UPDATE self-escalation blocked (role=%, update_raised=%)', v_role, v_blocked;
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

-- 8. Supplier self-verification blocked by guard_supplier_verification trigger
RESET role;
INSERT INTO public.suppliers (id, owner_uid, status, tier, app_env, data)
VALUES ('sup_rls_1', '00000000-0000-0000-0000-000000000010', 'pending_verification', 'standard', 'demo', '{"companyName":"Test Sup"}'::jsonb);
SET LOCAL role = authenticated;
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000010","email":"supplier1@pilot.test","email_verified":true,"role":"authenticated"}';
DO $$
DECLARE
  v_blocked boolean := false;
BEGIN
  BEGIN
    UPDATE public.suppliers SET status = 'verified', tier = 'gold_exporter' WHERE id = 'sup_rls_1';
  EXCEPTION WHEN OTHERS THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: supplier self-verification was allowed';
  END IF;
  RAISE NOTICE 'PASS: supplier self-verification blocked';
END $$;

-- 9. Buyer vs Supplier vs Outsider isolation on orders, RFQs (closed), and RFQ quotes
RESET role;
INSERT INTO public.rfqs (id, buyer_uid, status, app_env, data)
VALUES ('rfq_rls_closed', '00000000-0000-0000-0000-000000000020', 'closed', 'demo', '{"title":"Private RFQ"}'::jsonb);
INSERT INTO public.rfq_quotes (id, rfq_id, supplier_owner_uid, app_env, data)
VALUES ('q_rls_1', 'rfq_rls_closed', '00000000-0000-0000-0000-000000000010', 'demo', '{"priceUsd":100}'::jsonb);
INSERT INTO public.orders (id, buyer_uid, supplier_owner_uid, status, app_env, data)
VALUES ('ord_rls_1', '00000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000010', 'escrow_funded', 'demo', '{"totalUsd":500}'::jsonb);
SET LOCAL role = authenticated;
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000030","email":"outsider@pilot.test","email_verified":true,"role":"authenticated"}';
DO $$
DECLARE
  v_cnt integer;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.orders WHERE id = 'ord_rls_1';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: outsider read private order ord_rls_1';
  END IF;
  SELECT count(*) INTO v_cnt FROM public.rfqs WHERE id = 'rfq_rls_closed';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: outsider read closed RFQ rfq_rls_closed';
  END IF;
  SELECT count(*) INTO v_cnt FROM public.rfq_quotes WHERE id = 'q_rls_1';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FAIL: outsider read private quote q_rls_1';
  END IF;
  RAISE NOTICE 'PASS: outsider isolated from orders, closed RFQs, and quotes';
END $$;

-- 10. Partner self-referral blocked & commission_ledger write denied for non-admin
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000040","email":"partner@pilot.test","email_verified":true,"role":"authenticated"}';
DO $$
DECLARE
  v_self_ref_blocked boolean := false;
  v_ledger_blocked boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.partner_referrals (id, partner_owner_uid, referred_owner_uid, dedupe_key, app_env)
    VALUES ('ref_self_1', '00000000-0000-0000-0000-000000000040', '00000000-0000-0000-0000-000000000040', 'self_key', 'demo');
  EXCEPTION WHEN OTHERS THEN
    v_self_ref_blocked := true;
  END;
  BEGIN
    INSERT INTO public.commission_ledger (id, partner_owner_uid, payout_mode, status, app_env)
    VALUES ('com_evil_1', '00000000-0000-0000-0000-000000000040', 'sandbox_disabled', 'approved_sandbox', 'demo');
  EXCEPTION WHEN OTHERS THEN
    v_ledger_blocked := true;
  END;
  IF NOT v_self_ref_blocked OR NOT v_ledger_blocked THEN
    RAISE EXCEPTION 'FAIL: partner self-referral (%) or commission write (%) not blocked', v_self_ref_blocked, v_ledger_blocked;
  END IF;
  RAISE NOTICE 'PASS: partner self-referral and commission_ledger write denied';
END $$;

-- 11. Invited org member cannot self-promote to owner on accept
RESET role;
INSERT INTO public.organization_members (id, org_id, member_uid, email, role, status, app_env)
VALUES ('mem_rls_inv', 'org_rls_a', NULL, 'invitee@pilot.test', 'viewer', 'invited', 'demo');
SET LOCAL role = authenticated;
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000050","email":"invitee@pilot.test","email_verified":true,"role":"authenticated"}';
DO $$
DECLARE
  v_promo_blocked boolean := false;
BEGIN
  BEGIN
    UPDATE public.organization_members
    SET member_uid = '00000000-0000-0000-0000-000000000050', status = 'active', role = 'owner'
    WHERE id = 'mem_rls_inv';
  EXCEPTION WHEN OTHERS THEN
    v_promo_blocked := true;
  END;
  IF NOT v_promo_blocked THEN
    RAISE EXCEPTION 'FAIL: invited member self-promoted to owner';
  END IF;
  RAISE NOTICE 'PASS: invited member self-promotion to owner blocked';
END $$;

-- 12. Atomic RPC checks: place_reverse_auction_bid & book_lcl_slot
RESET role;
INSERT INTO public.reverse_auctions (id, buyer_uid, status, app_env, data)
VALUES ('auc_rls_1', '00000000-0000-0000-0000-000000000020', 'live', 'demo', '{"currentBestUsd":1000,"bidCount":0}'::jsonb);
INSERT INTO public.lcl_pools (id, creator_uid, status, app_env, data)
VALUES ('lcl_rls_1', '00000000-0000-0000-0000-000000000020', 'open', 'demo', '{"capacityCbm":28,"bookedCbm":4,"soloRatePerCbmUsd":140,"sharedRatePerCbmUsd":95,"participantCount":1}'::jsonb);
SET LOCAL role = authenticated;
SET LOCAL request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000010","email":"supplier1@pilot.test","email_verified":true,"role":"authenticated"}';
DO $$
DECLARE
  v_bid jsonb;
  v_booking jsonb;
BEGIN
  v_bid := public.place_reverse_auction_bid('auc_rls_1', 'bid_rls_1', 'sup_rls_1', 'Test Sup', 950, 14, 'Best offer', 'demo');
  IF (v_bid->>'bidPriceUsd')::numeric <> 950 THEN
    RAISE EXCEPTION 'FAIL: unexpected bid payload %', v_bid;
  END IF;
  v_booking := public.book_lcl_slot('lcl_rls_1', 'bk_rls_1', 'Test Buyer', 'Green Coffee', '0901.11', 2, 'demo');
  IF (v_booking->>'cbm')::numeric <> 2 THEN
    RAISE EXCEPTION 'FAIL: unexpected lcl booking payload %', v_booking;
  END IF;
  RAISE NOTICE 'PASS: place_reverse_auction_bid and book_lcl_slot executed atomically';
END $$;

-- 13. Demo vs Production app.environment separation helper
DO $$
BEGIN
  PERFORM set_config('app.environment', 'production', true);
  IF public.current_app_env() <> 'production' THEN
    RAISE EXCEPTION 'FAIL: current_app_env did not return production';
  END IF;
  PERFORM set_config('app.environment', 'demo', true);
  IF public.current_app_env() <> 'demo' THEN
    RAISE EXCEPTION 'FAIL: current_app_env did not return demo';
  END IF;
  RAISE NOTICE 'PASS: demo vs production environment helper verified';
END $$;

ROLLBACK;
