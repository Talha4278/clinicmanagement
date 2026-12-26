# Automatic WhatsApp messages

Clinics with this add-on send a confirmation when an appointment is booked or moved, and a reminder before the visit. It is off until you switch it on for a clinic.

## Set up once

1. **Meta:** create a system user token with `whatsapp_business_messaging`, add a payment method, and get the two templates below approved.
2. **Database:** run `supabase/migrations/20261226120000_whatsapp_reminders.sql` in the Supabase SQL editor.
3. **Function:** deploy it and set its secrets. Use a long random string for the cron secret.

   ```sh
   supabase functions deploy send-whatsapp-reminders --no-verify-jwt
   supabase secrets set WHATSAPP_ACCESS_TOKEN=... WHATSAPP_CRON_SECRET=...
   ```

4. **Schedule:** in the SQL editor, enable `pg_cron` and `pg_net`, save the same cron secret, and start the schedule.

   ```sql
   create extension if not exists pg_cron;
   create extension if not exists pg_net;

   select vault.create_secret('PASTE_THE_CRON_SECRET', 'whatsapp_cron_secret');

   select cron.schedule(
     'send-whatsapp-reminders',
     '*/5 * * * *',
     $$
     select net.http_post(
       url := 'https://PROJECT_REF.supabase.co/functions/v1/send-whatsapp-reminders',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'whatsapp_cron_secret')
       ),
       body := '{}'::jsonb,
       timeout_milliseconds := 120000
     )
     $$
   );
   ```

To stop every clinic's messages, run `select cron.unschedule('send-whatsapp-reminders');`.

## Templates

Category **Utility**, language **English** (`en`). If a clinic's number is in a separate WhatsApp account, create them there too.

`appointment_confirmation`

> Hello {{1}}, your appointment at {{2}} is booked for {{3}} at {{4}}. To change it or stop these messages, please call {{5}}. Replies to this number are not read.

`appointment_reminder`

> Hello {{1}}, this is a reminder of your appointment at {{2}} on {{3}} at {{4}}. To change it or stop these messages, please call {{5}}. Replies to this number are not read.

## Switch on a clinic

`phone_number_id` is the long ID in WhatsApp Manager, not the phone number. `contact_phone` is the number patients should call.

```sql
insert into whatsapp_settings (clinic_id, enabled, phone_number_id, contact_phone, timezone, country_code, reminder_hours, monthly_limit)
values ('CLINIC_ID', true, 'PHONE_NUMBER_ID', '0300 1234567', 'Asia/Karachi', '92', 24, 600);
```

Switch it off with `update whatsapp_settings set enabled = false where clinic_id = 'CLINIC_ID';`.

Staff then see a tick box when booking: "Patient agreed to automatic WhatsApp messages". Only ticked patients are messaged, because WhatsApp requires their consent.

## How it behaves

- The first message goes out 2 to 7 minutes after booking, so staff can correct mistakes.
- Nothing is sent for visits less than an hour away, or to suspended clinics.
- A visit booked close to its reminder time gets only the confirmation.
- When the monthly limit is reached, sending stops until the next month in the clinic's time zone. Confirmations and reminders both count.
- "Sent" means WhatsApp accepted the message. Delivery and replies are not tracked yet.
- If WhatsApp refuses a message because of the account (expired token, unpaid balance, unapproved template), it is tried again every 5 minutes until an hour before the visit.
