/*
# Automatic WhatsApp confirmations and reminders (paid add-on, off by default)

1. whatsapp_settings: one row per clinic that has the add-on. Set by the Clinsyst owner in the
   Supabase dashboard; clinic staff can't read or change it.
2. whatsapp_consents: patients who agreed to automatic messages. Nobody else is messaged.
3. whatsapp_messages: every automatic message and what happened to it.
4. claim_whatsapp_messages(): picks what is due, for the send-whatsapp-reminders function only.
5. my_whatsapp_reminders(): whether the caller's clinic has the add-on, and its usage this month.

Only adds new tables and functions. Nothing is sent until a clinic's row has enabled = true and
the schedule in docs/whatsapp-reminders.md is running.
*/

BEGIN;

-- ─── 1. Tables ────────────────────────────────────────────────────────────────

CREATE TABLE public.whatsapp_settings (
  clinic_id text PRIMARY KEY REFERENCES public.clinics(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  enabled_at timestamptz,
  phone_number_id text CHECK (phone_number_id ~ '^\d+$'),
  contact_phone text CHECK (trim(contact_phone) <> ''),
  -- The cast fails for a name Postgres doesn't know, so a typo can't be saved
  timezone text NOT NULL DEFAULT 'Asia/Karachi'
    CHECK ((timestamp '2000-01-01' AT TIME ZONE timezone) IS NOT NULL),
  country_code text NOT NULL DEFAULT '92' CHECK (country_code ~ '^[1-9]\d{0,2}$'),
  reminder_hours integer NOT NULL DEFAULT 24 CHECK (reminder_hours BETWEEN 2 AND 72),
  monthly_limit integer NOT NULL DEFAULT 600 CHECK (monthly_limit >= 0),
  CHECK (NOT enabled OR (phone_number_id IS NOT NULL AND contact_phone IS NOT NULL))
);

CREATE TABLE public.whatsapp_consents (
  patient_id uuid PRIMARY KEY REFERENCES public.patients(id) ON DELETE CASCADE,
  clinic_id text NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.whatsapp_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id text NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  -- Kept when the appointment is deleted, so the monthly count stays right
  appointment_id uuid REFERENCES public.appointments(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('confirmation', 'reminder')),
  starts_at timestamptz NOT NULL,
  -- sending: claimed, no answer yet. retry: refused for a reason that can pass.
  -- unknown: no answer came, so it may have been sent and must not be repeated.
  status text NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'sent', 'retry', 'failed', 'unknown')),
  error text,
  whatsapp_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_whatsapp_messages_appointment ON public.whatsapp_messages (appointment_id);
CREATE INDEX idx_whatsapp_messages_clinic_month ON public.whatsapp_messages (clinic_id, created_at);
CREATE INDEX idx_whatsapp_messages_open ON public.whatsapp_messages (attempted_at) WHERE status IN ('sending', 'retry');

-- ─── 2. Access ────────────────────────────────────────────────────────────────

ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.whatsapp_settings, public.whatsapp_consents, public.whatsapp_messages FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.whatsapp_settings, public.whatsapp_consents, public.whatsapp_messages TO service_role;
GRANT SELECT, INSERT, DELETE ON public.whatsapp_consents TO authenticated;
GRANT SELECT ON public.whatsapp_messages TO authenticated;

CREATE POLICY whatsapp_consents_clinic_select ON public.whatsapp_consents FOR SELECT TO authenticated
  USING (clinic_id = (SELECT public.current_clinic_id()));
CREATE POLICY whatsapp_consents_clinic_insert ON public.whatsapp_consents FOR INSERT TO authenticated
  WITH CHECK (clinic_id = (SELECT public.current_clinic_id())
    AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.clinic_id = whatsapp_consents.clinic_id));
CREATE POLICY whatsapp_consents_clinic_delete ON public.whatsapp_consents FOR DELETE TO authenticated
  USING (clinic_id = (SELECT public.current_clinic_id()));
CREATE POLICY whatsapp_messages_clinic_select ON public.whatsapp_messages FOR SELECT TO authenticated
  USING (clinic_id = (SELECT public.current_clinic_id()));

-- ─── 3. Switching on ──────────────────────────────────────────────────────────
-- Appointments booked before this moment get a reminder but no late confirmation.

CREATE FUNCTION public.set_whatsapp_enabled_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.enabled AND (TG_OP = 'INSERT' OR NOT OLD.enabled) THEN
    NEW.enabled_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER whatsapp_settings_enabled_at
  BEFORE INSERT OR UPDATE ON public.whatsapp_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_whatsapp_enabled_at();

-- ─── 4. Usage ─────────────────────────────────────────────────────────────────

CREATE FUNCTION public.whatsapp_used_this_month(p_clinic_id text)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT count(*)::integer
  FROM public.whatsapp_settings s
  JOIN public.whatsapp_messages m ON m.clinic_id = s.clinic_id
  WHERE s.clinic_id = p_clinic_id
    AND m.status <> 'failed'
    AND m.created_at >= date_trunc('month', now() AT TIME ZONE s.timezone) AT TIME ZONE s.timezone;
$$;

CREATE FUNCTION public.my_whatsapp_reminders()
RETURNS TABLE (monthly_limit integer, used integer)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.monthly_limit, public.whatsapp_used_this_month(s.clinic_id)
  FROM public.whatsapp_settings s
  WHERE s.clinic_id = public.current_clinic_id() AND s.enabled;
$$;

-- ─── 5. Claiming due messages ─────────────────────────────────────────────────

-- Scheduled appointments that may be messaged now. Appointment times are free text, so anything
-- that isn't HH:MM is left out instead of stopping every clinic's messages.
CREATE VIEW public.whatsapp_eligible_appointments WITH (security_invoker = true) AS
SELECT * FROM (
  SELECT a.id, a.clinic_id, a.created_at, s.enabled_at, s.reminder_hours,
    CASE WHEN a.appointment_time ~ '^([01]?\d|2[0-3]):[0-5]\d(:[0-5]\d)?$'
      THEN (a.appointment_date + a.appointment_time::time) AT TIME ZONE s.timezone
    END AS starts_at
  FROM public.appointments a
  JOIN public.whatsapp_settings s ON s.clinic_id = a.clinic_id AND s.enabled
  JOIN public.clinics c ON c.id = a.clinic_id AND c.status <> 'suspended'
  JOIN public.patients p ON p.id = a.patient_id AND p.clinic_id = a.clinic_id
  JOIN public.whatsapp_consents k ON k.patient_id = p.id AND k.clinic_id = a.clinic_id
  WHERE a.status = 'scheduled'
    AND a.appointment_date >= current_date - 1
) e
-- Too close to the visit, a message no longer helps
WHERE e.starts_at > now() + interval '1 hour';

REVOKE ALL ON public.whatsapp_eligible_appointments FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.claim_whatsapp_messages()
RETURNS TABLE (
  id uuid, template text, phone text, country_code text, phone_number_id text, params text[]
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  clinic record;
  remaining integer;
  claimed uuid[] := '{}';
  batch uuid[];
BEGIN
  -- Two overlapping runs would claim the same appointments
  IF NOT pg_try_advisory_xact_lock(hashtextextended('claim_whatsapp_messages', 0)) THEN
    RETURN;
  END IF;

  UPDATE public.whatsapp_messages m
  SET status = 'unknown', error = 'WhatsApp did not answer, so this may not have been sent'
  WHERE m.status = 'sending' AND m.attempted_at < now() - interval '10 minutes';

  -- The appointment may have moved, been cancelled or lost consent since the first attempt
  UPDATE public.whatsapp_messages m
  SET status = 'failed', error = coalesce(m.error, 'Not sent in time')
  WHERE m.status = 'retry' AND NOT EXISTS (
    SELECT 1 FROM public.whatsapp_eligible_appointments e
    WHERE e.id = m.appointment_id AND e.starts_at = m.starts_at
  );

  WITH picked AS (
    SELECT m.id FROM public.whatsapp_messages m
    WHERE m.status = 'retry'
    ORDER BY m.attempted_at
    LIMIT 50
  ), updated AS (
    UPDATE public.whatsapp_messages m SET status = 'sending', attempted_at = now()
    FROM picked WHERE m.id = picked.id
    RETURNING m.id
  )
  SELECT coalesce(array_agg(u.id), '{}') INTO claimed FROM updated u;

  FOR clinic IN
    SELECT s.clinic_id, s.monthly_limit FROM public.whatsapp_settings s WHERE s.enabled ORDER BY random()
  LOOP
    EXIT WHEN cardinality(claimed) >= 100;
    remaining := least(20, clinic.monthly_limit - public.whatsapp_used_this_month(clinic.clinic_id));
    CONTINUE WHEN remaining <= 0;

    WITH due AS (
      SELECT e.id, e.clinic_id, e.starts_at,
        CASE
          -- New, or moved since the last message about it
          WHEN last_message.starts_at IS DISTINCT FROM e.starts_at
            AND (e.created_at >= e.enabled_at OR last_message.starts_at IS NOT NULL)
            THEN 'confirmation'
          WHEN now() >= e.starts_at - make_interval(hours => e.reminder_hours)
            -- A confirmation sent around the reminder time already did the job
            AND NOT EXISTS (
              SELECT 1 FROM public.whatsapp_messages m
              WHERE m.appointment_id = e.id AND m.starts_at = e.starts_at
                AND (m.kind = 'reminder' OR (m.status <> 'failed'
                  AND m.created_at > e.starts_at - make_interval(hours => e.reminder_hours + 3)))
            )
            THEN 'reminder'
        END AS kind
      FROM public.whatsapp_eligible_appointments e
      LEFT JOIN LATERAL (
        SELECT m.starts_at FROM public.whatsapp_messages m
        WHERE m.appointment_id = e.id
        ORDER BY m.created_at DESC LIMIT 1
      ) last_message ON true
      WHERE e.clinic_id = clinic.clinic_id
        -- Leaves staff a moment to correct a booking they just saved
        AND e.created_at < now() - interval '2 minutes'
    ), inserted AS (
      INSERT INTO public.whatsapp_messages (clinic_id, appointment_id, kind, starts_at)
      SELECT d.clinic_id, d.id, d.kind, d.starts_at FROM due d
      WHERE d.kind IS NOT NULL
      ORDER BY d.starts_at
      LIMIT remaining
      RETURNING id
    )
    SELECT coalesce(array_agg(i.id), '{}') INTO batch FROM inserted i;

    claimed := claimed || batch;
  END LOOP;

  RETURN QUERY
  SELECT m.id, 'appointment_' || m.kind, p.phone, s.country_code, s.phone_number_id,
    ARRAY[
      p.name,
      c.name,
      to_char(m.starts_at AT TIME ZONE s.timezone, 'Dy FMDD Mon'),
      to_char(m.starts_at AT TIME ZONE s.timezone, 'FMHH12:MI AM'),
      s.contact_phone
    ]
  FROM public.whatsapp_messages m
  JOIN public.appointments a ON a.id = m.appointment_id
  JOIN public.patients p ON p.id = a.patient_id
  JOIN public.clinics c ON c.id = m.clinic_id
  JOIN public.whatsapp_settings s ON s.clinic_id = m.clinic_id
  WHERE m.id = ANY (claimed);
END;
$$;

REVOKE ALL ON FUNCTION public.set_whatsapp_enabled_at(), public.whatsapp_used_this_month(text),
  public.my_whatsapp_reminders(), public.claim_whatsapp_messages() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.my_whatsapp_reminders() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_whatsapp_messages() TO service_role;

COMMIT;
