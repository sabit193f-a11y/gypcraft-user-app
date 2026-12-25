import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  elevated?: boolean;
}

export function Toast({ toast, onDismiss, elevated = false }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isSuccess = toast.tone === 'success';
  const positionClass = elevated
    ? 'bottom-[calc(9.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-24'
    : 'bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:bottom-6';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed ${positionClass} left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0 z-50 w-[calc(100%-2rem)] max-w-md rounded-xl border px-4 py-3 flex items-start gap-3 shadow-md gc-pop-in ${
        isSuccess
          ? 'bg-[#1B4332] border-[#133024] text-white'
          : 'bg-[#7A271A] border-[#5D1D13] text-white'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#DFC99B]" />
      ) : (
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-200" />
      )}
      <p className="text-sm font-medium leading-snug flex-1">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 -m-1 rounded-lg hover:bg-white/15 shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
