import { MessageSquare } from 'lucide-react';

interface ManualPaymentContactProps {
  clinicName: string;
  planName: string;
  price: string;
}

/** Shown to clinics outside Pakistan while card payments are switched off. */
export default function ManualPaymentContact({ clinicName, planName, price }: ManualPaymentContactProps) {
  const message = `Hi, I would like to pay for ${clinicName || 'my clinic'}: ${planName} (${price}). How can I pay?`;

  return (
    <div className="p-5 rounded-2xl border-2 border-sky-300 bg-sky-50/60 space-y-4">
      <div className="space-y-1.5">
        <h4 className="font-bold text-sm text-gray-900">Pay with help from our team</h4>
        <p className="text-xs text-gray-600 leading-relaxed">
          Card payments are not available at the moment. Message us on WhatsApp and we will arrange payment for{' '}
          <strong>{planName}</strong> ({price}) and activate your plan once it is received.
        </p>
      </div>
      <a
        href={`https://wa.me/923093622732?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
      >
        <MessageSquare size={14} />
        <span>Message us on WhatsApp</span>
      </a>
    </div>
  );
}
