-- =============================================================================
-- VietSource Global — Demo-Only Seed Guard (SMP15)
-- Production safety: Executes ONLY when current_setting('app.environment', true) = 'demo'.
-- Production starts 100% clean and NEVER deletes existing records.
-- =============================================================================

DO $$
BEGIN
  IF lower(coalesce(current_setting('app.environment', true), 'demo')) <> 'demo' THEN
    RAISE NOTICE 'Skipping demo seed: app.environment is not demo.';
    RETURN;
  END IF;

  INSERT INTO public.suppliers (
    id, owner_uid, company_name, province, main_category, status, tier,
    membership_duration_months, membership_expires_at, app_env, data
  ) VALUES (
    'sup_demo_01', 'demo_owner_01', 'VietSource Demo Roastery', 'Lam Dong',
    'agri_coffee', 'verified', 'gold_exporter', 12, '2027-12-31', 'demo',
    jsonb_build_object(
      'id', 'sup_demo_01',
      'ownerUid', 'demo_owner_01',
      'companyName', 'VietSource Demo Roastery',
      'province', 'Lam Dong',
      'mainCategory', 'agri_coffee',
      'status', 'verified',
      'tier', 'gold_exporter',
      'isDemo', true
    )
  )
  ON CONFLICT (id) DO NOTHING;
END $$;
