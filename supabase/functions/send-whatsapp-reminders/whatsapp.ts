export interface ClaimedMessage {
  id: string;
  template: string;
  phone: string;
  country_code: string;
  phone_number_id: string;
  params: string[];
}

export interface SendResult {
  status: 'sent' | 'retry' | 'failed' | 'unknown';
  whatsapp_id?: string;
  error?: string;
}

const API_URL = 'https://graph.facebook.com/v26.0';

// Problems with the account, not the patient: expired token, missing permission, rate limits,
// unpaid account, missing or paused template. These are tried again until the visit is too close.
const RETRY_CODES = new Set([
  4, 10, 190, 200, 80007, 130429, 131005, 131016, 131042, 131048, 131056, 132001, 132015, 133010,
]);

/**
 * Turns a phone number as typed by staff into the international digits WhatsApp expects.
 */
export function toWhatsAppNumber(phone: string, countryCode: string): string | null {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = countryCode + digits.slice(1);
  } else if (!phone.trim().startsWith('+') && digits.length <= 10) {
    digits = countryCode + digits;
  }
  // "+92 0300 1234567" keeps a zero that only belongs in the local form
  if (digits.startsWith(`${countryCode}0`)) {
    digits = countryCode + digits.slice(countryCode.length + 1);
  }
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
}

export async function sendMessage(message: ClaimedMessage, token: string): Promise<SendResult> {
  const to = toWhatsAppNumber(message.phone, message.country_code);
  if (!to) return { status: 'failed', error: 'The phone number is not valid' };

  let response: Response;
  let body: any;
  try {
    response = await fetch(`${API_URL}/${message.phone_number_id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: message.template,
          language: { code: 'en' },
          components: [
            {
              type: 'body',
              // WhatsApp rejects line breaks, tabs and long runs of spaces
              parameters: message.params.map((text) => ({ type: 'text', text: text.replace(/\s+/g, ' ').trim() })),
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    body = await response.json();
  } catch (error) {
    // It may have gone out before the connection failed, so it isn't tried again
    console.error(`[WhatsApp] No usable answer for ${message.id}:`, error);
    return { status: 'unknown', error: 'WhatsApp did not answer, so this may not have been sent' };
  }

  if (response.ok) return { status: 'sent', whatsapp_id: body.messages?.[0]?.id };

  const error = body.error ?? {};
  console.error(`[WhatsApp] ${message.id} refused (${response.status}, code ${error.code}): ${error.message}`);
  const canPass = response.status === 429 || response.status >= 500 || error.is_transient || RETRY_CODES.has(error.code);
  return { status: canPass ? 'retry' : 'failed', error: error.message ?? `WhatsApp error ${response.status}` };
}
