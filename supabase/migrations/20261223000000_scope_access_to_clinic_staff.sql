/*
# Scope clinic data access to signed-in clinic staff

1. Every clinic table is readable and writable only by active staff of the clinic that owns the row.
2. Only clinic admins manage staff, edit the clinic profile, or delete patients and invoices.
3. Plan, status, seat and trial fields can't be changed from the browser. They are set by the
   payment webhook (service role) or in the Supabase dashboard.
4. register_my_clinic() creates the clinic and its first admin for a newly signed-up owner.

This only changes access rules. It does not modify or delete existing rows.
Staff rows with an empty user_id have no login and get no access until they are linked.
*/

BEGIN;

-- ─── 1. Helpers ───────────────────────────────────────────────────────────────
-- SECURITY DEFINER so the staff lookup doesn't recurse into the staff policies.

CREATE OR REPLACE FUNCTION public.current_clinic_id()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.clinic_id FROM public.staff s
  WHERE s.user_id = auth.uid() AND s.active;
$$;

CREATE OR REPLACE FUNCTION public.is_clinic_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff s
    WHERE s.user_id = auth.uid() AND s.active AND s.role = 'admin'
  );
$$;

-- ─── 2. Clinic registration ───────────────────────────────────────────────────
-- Uses the details the owner entered at sign-up. Those details are supplied by the user, so they
-- may only ever create a new clinic and never grant access to one that already exists.

CREATE OR REPLACE FUNCTION public.register_my_clinic()
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  uid uuid := auth.uid();
  account_email text;
  meta jsonb;
  existing_clinic text;
  new_id text;
  new_slug text;
  new_plan text;
  seats integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(uid::text, 0));

  SELECT s.clinic_id INTO existing_clinic FROM public.staff s WHERE s.user_id = uid;
  IF FOUND THEN
    RETURN existing_clinic;
  END IF;

  SELECT u.email, u.raw_user_meta_data INTO account_email, meta FROM auth.users u WHERE u.id = uid;

  IF coalesce(trim(meta->>'clinic_name'), '') = '' OR coalesce(trim(meta->>'owner_name'), '') = '' THEN
    RAISE EXCEPTION 'This account is not linked to a clinic' USING ERRCODE = 'P0002';
  END IF;

  -- An account whose clinic or staff record already exists has to be linked by hand.
  IF EXISTS (SELECT 1 FROM public.clinics c WHERE c.id = meta->>'clinic_id' OR lower(c.owner_email) = lower(account_email))
     OR EXISTS (SELECT 1 FROM public.staff s WHERE lower(s.email) = lower(account_email)) THEN
    RAISE EXCEPTION 'This account is not linked to its clinic yet' USING ERRCODE = 'P0002';
  END IF;

  new_plan := CASE WHEN meta->>'plan' IN ('starter', 'pro', 'enterprise') THEN meta->>'plan' ELSE 'starter' END;
  seats := CASE new_plan WHEN 'enterprise' THEN 25 WHEN 'pro' THEN 5 ELSE 2 END;
  new_id := 'clinic-' || gen_random_uuid()::text;
  new_slug := coalesce(nullif(trim(BOTH '-' FROM regexp_replace(lower(meta->>'clinic_name'), '[^a-z0-9]+', '-', 'g')), ''), 'clinic');
  IF EXISTS (SELECT 1 FROM public.clinics c WHERE c.slug = new_slug) THEN
    new_slug := new_slug || '-' || left(md5(new_id), 6);
  END IF;

  INSERT INTO public.clinics
    (id, name, slug, plan, max_seats, max_concurrent_sessions, owner_name, owner_email, phone, address, tagline, status, trial_ends_at)
  VALUES
    (new_id, trim(meta->>'clinic_name'), new_slug, new_plan, seats, seats, trim(meta->>'owner_name'), lower(account_email),
     nullif(trim(meta->>'phone'), ''), nullif(trim(meta->>'address'), ''), nullif(trim(meta->>'tagline'), ''),
     'trial', now() + interval '14 days');

  INSERT INTO public.staff (user_id, clinic_id, name, role, email, phone, specialization, active)
  VALUES (uid, new_id, trim(meta->>'owner_name'), 'admin', lower(account_email), nullif(trim(meta->>'phone'), ''),
          coalesce(nullif(trim(meta->>'tagline'), ''), 'Clinic Lead / Administrator'), true);

  RETURN new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.current_clinic_id(), public.is_clinic_admin(), public.register_my_clinic() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_clinic_id(), public.is_clinic_admin(), public.register_my_clinic() TO authenticated;

-- ─── 3. Remove every existing policy and all signed-out access ────────────────
-- Policies are additive, so one leftover rule would undo the ones below.

DO $$
DECLARE
  tbl text;
  pol text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'clinics', 'staff', 'patients', 'appointments', 'invoices', 'invoice_items',
    'inventory_items', 'examinations', 'treatments', 'prescriptions', 'prescription_items'
  ] LOOP
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = tbl LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', pol, tbl);
    END LOOP;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', tbl);
  END LOOP;

  -- Clinic records: active staff of the same clinic.
  FOREACH tbl IN ARRAY ARRAY[
    'patients', 'appointments', 'invoices', 'inventory_items', 'examinations', 'treatments', 'prescriptions'
  ] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (clinic_id = (SELECT public.current_clinic_id()))', tbl || '_clinic_select', tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (clinic_id = (SELECT public.current_clinic_id()))', tbl || '_clinic_insert', tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (clinic_id = (SELECT public.current_clinic_id())) WITH CHECK (clinic_id = (SELECT public.current_clinic_id()))', tbl || '_clinic_update', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (clinic_id = (SELECT public.current_clinic_id())%s)',
      tbl || '_clinic_delete', tbl,
      CASE WHEN tbl IN ('patients', 'invoices') THEN ' AND (SELECT public.is_clinic_admin())' ELSE '' END
    );
  END LOOP;
END $$;

-- ─── 4. Line items follow their parent record ─────────────────────────────────

GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_items, public.prescription_items TO authenticated;

CREATE POLICY invoice_items_clinic_all ON public.invoice_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id AND i.clinic_id = (SELECT public.current_clinic_id())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id AND i.clinic_id = (SELECT public.current_clinic_id())));

CREATE POLICY prescription_items_clinic_all ON public.prescription_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.prescriptions p WHERE p.id = prescription_id AND p.clinic_id = (SELECT public.current_clinic_id())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.prescriptions p WHERE p.id = prescription_id AND p.clinic_id = (SELECT public.current_clinic_id())));

-- ─── 5. Staff ─────────────────────────────────────────────────────────────────

GRANT SELECT, INSERT, DELETE ON public.staff TO authenticated;
GRANT UPDATE (name, role, email, phone, specialization, active) ON public.staff TO authenticated;

CREATE POLICY staff_clinic_select ON public.staff FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR clinic_id = (SELECT public.current_clinic_id()));

CREATE POLICY staff_admin_insert ON public.staff FOR INSERT TO authenticated
  WITH CHECK (clinic_id = (SELECT public.current_clinic_id()) AND (SELECT public.is_clinic_admin()));

CREATE POLICY staff_admin_update ON public.staff FOR UPDATE TO authenticated
  USING (clinic_id = (SELECT public.current_clinic_id()) AND (SELECT public.is_clinic_admin()))
  WITH CHECK (clinic_id = (SELECT public.current_clinic_id()));

CREATE POLICY staff_admin_delete ON public.staff FOR DELETE TO authenticated
  USING (clinic_id = (SELECT public.current_clinic_id()) AND (SELECT public.is_clinic_admin())
         AND user_id IS DISTINCT FROM (SELECT auth.uid()));

-- ─── 6. Clinics ───────────────────────────────────────────────────────────────
-- Profile columns only. Some of these were added outside the migrations, so grant those that exist.

GRANT SELECT ON public.clinics TO authenticated;

DO $$
DECLARE
  col text;
BEGIN
  FOR col IN
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'clinics' AND column_name IN (
      'name', 'tagline', 'address', 'phone', 'owner_email', 'logo_url', 'tax_number',
      'tooth_notation', 'timezone', 'tax_rate', 'tax_label', 'currency_symbol'
    )
  LOOP
    EXECUTE format('GRANT UPDATE (%I) ON public.clinics TO authenticated', col);
  END LOOP;
END $$;

CREATE POLICY clinics_staff_select ON public.clinics FOR SELECT TO authenticated
  USING (id = (SELECT public.current_clinic_id()));

CREATE POLICY clinics_admin_update ON public.clinics FOR UPDATE TO authenticated
  USING (id = (SELECT public.current_clinic_id()) AND (SELECT public.is_clinic_admin()))
  WITH CHECK (id = (SELECT public.current_clinic_id()));

COMMIT;
