import { supabase } from './supabase';
import { isDemoMode } from './demoData';

export interface ReminderUsage {
  monthly_limit: number;
  used: number;
}

export interface AutomaticMessage {
  appointment_id: string;
  kind: 'confirmation' | 'reminder';
  status: 'sending' | 'sent' | 'retry' | 'failed' | 'unknown';
  error: string | null;
}

export interface ReminderData {
  usage: ReminderUsage;
  /** Newest message for each appointment */
  messages: Map<string, AutomaticMessage>;
  /** Patients who agreed to automatic messages */
  consents: Set<string>;
}

const PAGE_SIZE = 1000;

async function loadConsents(clinicId: string): Promise<Set<string>> {
  const consents = new Set<string>();
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('whatsapp_consents')
      .select('patient_id')
      .eq('clinic_id', clinicId)
      .order('patient_id')
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    data.forEach((row) => consents.add(row.patient_id));
    if (data.length < PAGE_SIZE) return consents;
  }
}

/**
 * Returns null when the clinic doesn't have automatic WhatsApp messages.
 */
export async function loadReminderData(clinicId: string): Promise<ReminderData | null> {
  if (isDemoMode()) return null;

  const { data: usage, error } = await supabase.rpc('my_whatsapp_reminders').maybeSingle<ReminderUsage>();
  if (error || !usage) return null;

  const [consents, recent] = await Promise.all([
    loadConsents(clinicId),
    supabase
      .from('whatsapp_messages')
      .select('appointment_id, kind, status, error')
      .eq('clinic_id', clinicId)
      .not('appointment_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE),
  ]);
  if (recent.error) throw recent.error;

  const messages = new Map<string, AutomaticMessage>();
  for (const message of recent.data as AutomaticMessage[]) {
    if (!messages.has(message.appointment_id)) messages.set(message.appointment_id, message);
  }
  return { usage, messages, consents };
}

export async function saveConsent(clinicId: string, patientId: string, agreed: boolean): Promise<string | null> {
  const { error } = agreed
    ? await supabase
        .from('whatsapp_consents')
        .upsert({ patient_id: patientId, clinic_id: clinicId }, { onConflict: 'patient_id', ignoreDuplicates: true })
    : await supabase.from('whatsapp_consents').delete().eq('patient_id', patientId);
  return error?.message ?? null;
}

export function describeMessage(message: AutomaticMessage): { text: string; problem: boolean } {
  const name = message.kind === 'confirmation' ? 'Confirmation' : 'Reminder';
  switch (message.status) {
    case 'sent':
      return { text: `${name} sent`, problem: false };
    case 'sending':
      return { text: `${name} sending`, problem: false };
    case 'retry':
      return { text: `${name} delayed`, problem: true };
    case 'unknown':
      return { text: `${name} may not have been sent`, problem: true };
    case 'failed':
      return { text: `${name} not sent`, problem: true };
  }
}
