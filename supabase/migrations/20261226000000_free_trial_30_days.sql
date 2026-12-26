/*
# Free trial: 30 days for new clinics

New clinics get their first month free instead of 14 days. Clinics that already
exist keep their current trial end date. The only change to register_my_clinic()
is the trial length. Safe to run more than once.
*/

BEGIN;

ALTER TABLE public.clinics ALTER COLUMN trial_ends_at SET DEFAULT (now() + interval '30 days');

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
     'trial', now() + interval '30 days');

  INSERT INTO public.staff (user_id, clinic_id, name, role, email, phone, specialization, active)
  VALUES (uid, new_id, trim(meta->>'owner_name'), 'admin', lower(account_email), nullif(trim(meta->>'phone'), ''),
          coalesce(nullif(trim(meta->>'tagline'), ''), 'Clinic Lead / Administrator'), true);

  RETURN new_id;
END;
$$;

COMMIT;
