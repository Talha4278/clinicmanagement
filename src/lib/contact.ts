export const SALES_WHATSAPP_DISPLAY = '+44 7446 957161';
export const SALES_WHATSAPP_NUMBER = '447446957161';
export const SALES_EMAIL = 'admin@buraqdev.com';

export function salesWhatsAppUrl(message: string): string {
  return `https://wa.me/${SALES_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function salesEmailUrl(subject: string, message: string): string {
  return `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}
