// Sends the automatic WhatsApp confirmations and reminders that are due.
// Called every 5 minutes by the database schedule. Setup: docs/whatsapp-reminders.md
//
// Deploy command:
// supabase functions deploy send-whatsapp-reminders --no-verify-jwt
//
// Required secrets: WHATSAPP_ACCESS_TOKEN, WHATSAPP_CRON_SECRET

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { sendMessage, type ClaimedMessage } from "./whatsapp.ts";

const PARALLEL_SENDS = 10;

Deno.serve(async (req) => {
  const token = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
  const cronSecret = Deno.env.get("WHATSAPP_CRON_SECRET");

  // Checked before claiming, so a missing secret doesn't use up anyone's messages
  if (!token || !cronSecret) {
    console.error("WHATSAPP_ACCESS_TOKEN or WHATSAPP_CRON_SECRET is not set");
    return Response.json({ error: "Not configured" }, { status: 500 });
  }
  if (req.headers.get("x-cron-secret") !== cronSecret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data, error } = await supabase.rpc("claim_whatsapp_messages");
  if (error) {
    console.error("Could not claim messages:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }

  const messages = data as ClaimedMessage[];
  const counts = { sent: 0, retry: 0, failed: 0, unknown: 0 };

  for (let i = 0; i < messages.length; i += PARALLEL_SENDS) {
    await Promise.all(
      messages.slice(i, i + PARALLEL_SENDS).map(async (message) => {
        const result = await sendMessage(message, token);
        counts[result.status]++;
        const { error: saveError } = await supabase
          .from("whatsapp_messages")
          .update({ status: result.status, error: result.error ?? null, whatsapp_id: result.whatsapp_id ?? null })
          .eq("id", message.id);
        // Left as "sending", which later becomes "unknown" and is not repeated
        if (saveError) console.error(`Could not save the result of ${message.id}:`, saveError);
      }),
    );
  }

  return Response.json(counts);
});
