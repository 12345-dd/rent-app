import { Check, Copy, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../shared/ui/Button';
import { Modal } from '../../../shared/ui/Modal';
import { formatPhone } from '../../../shared/utils/phone';
import { billMessage, whatsappLink } from '../utils/billMessage';

/**
 * Shows the bill as a WhatsApp message, which you can change before sending.
 * "Open WhatsApp" opens the family's chat with the message typed in; you press
 * send in WhatsApp yourself, so nothing goes out from the app.
 */
export function SendBillDialog({ bill, ledger, onClose }) {
  const [text, setText] = useState(() => billMessage({ bill, ledger }));
  const [copied, setCopied] = useState(false);
  const tenant = bill.tenancy?.tenant;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Send bill on WhatsApp"
      description={tenant?.phone ? `To ${tenant.name}, ${formatPhone(tenant.phone)}` : `${tenant?.name ?? ''} has no phone number`}
    >
      <div className="space-y-4">
        {!ledger && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
            Couldn’t load their rent account, so the message has this bill only, without payments or other dues.
          </p>
        )}
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Message (you can change it)</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={14}
            className="mt-1.5 w-full resize-y rounded-lg bg-white px-3 py-2.5 font-mono text-[13px] leading-relaxed text-slate-800 ring-1 ring-slate-300 focus:ring-2 focus:ring-brand-600 focus:outline-none"
          />
        </label>
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row">
          <Button variant="secondary" onClick={copy}>
            {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy message'}
          </Button>
          <a
            href={whatsappLink(tenant?.phone, text)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-base font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 active:scale-[0.98]"
          >
            <MessageCircle size={18} aria-hidden="true" />
            Open WhatsApp
          </a>
        </div>
        <p role="status" className="sr-only">
          {copied ? 'Message copied' : ''}
        </p>
      </div>
    </Modal>
  );
}
