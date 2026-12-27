import { useEffect } from 'react';
import { Mail, MessageSquare, X } from 'lucide-react';
import {
  SALES_EMAIL,
  SALES_WHATSAPP_DISPLAY,
  salesEmailUrl,
  salesWhatsAppUrl,
} from '../lib/contact';

interface ContactSalesOptionsProps {
  subject: string;
  message: string;
}

/** The two ways to reach sales, with the message already written. */
export function ContactSalesOptions({ subject, message }: ContactSalesOptionsProps) {
  return (
    <div className="space-y-3">
      <a
        href={salesWhatsAppUrl(message)}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
      >
        <MessageSquare size={18} className="flex-shrink-0" />
        <span className="text-left">
          <span className="block text-sm font-bold">WhatsApp</span>
          <span className="block text-xs">{SALES_WHATSAPP_DISPLAY}</span>
        </span>
      </a>
      <a
        href={salesEmailUrl(subject, message)}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-900 transition-colors"
      >
        <Mail size={18} className="flex-shrink-0 text-sky-700" />
        <span className="text-left">
          <span className="block text-sm font-bold">Email</span>
          <span className="block text-xs text-gray-600">{SALES_EMAIL}</span>
        </span>
      </a>
    </div>
  );
}

interface ContactSalesModalProps {
  isOpen: boolean;
  onClose: () => void;
  clinicName: string;
  planName: string;
  price: string;
}

export default function ContactSalesModal({
  isOpen,
  onClose,
  clinicName,
  planName,
  price,
}: ContactSalesModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const clinic = clinicName || 'my clinic';

  return (
    <div
      className="fixed inset-0 z-50 !mt-0 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-sales-title"
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 id="contact-sales-title" className="text-lg font-bold text-gray-900">
              Contact Sales
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {planName}, {price}. Choose how you want to reach us and we will set up your plan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
          >
            <X size={18} />
          </button>
        </div>
        <ContactSalesOptions
          subject={`Clinsyst ${planName}: ${clinic}`}
          message={`Hi, I would like the ${planName} plan (${price}) for ${clinic}.`}
        />
      </div>
    </div>
  );
}
