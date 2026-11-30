import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const handleConfirmChoice = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, confirm }}>
      {children}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-lg border shadow-xl text-xs font-medium transition-all ${
              t.tone === 'success'
                ? 'bg-[#1E7F74] text-[#FBF4E4] border-[#F2C96B]/60'
                : t.tone === 'error'
                ? 'bg-[#8B0F1F] text-[#FBF4E4] border-[#F2C96B]/70'
                : 'bg-[#2B060B] text-[#FBF4E4] border-[#D4A437]/60'
            }`}
          >
            {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#F2C96B]" />}
            {t.tone === 'error' && <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F2C96B]" />}
            {t.tone === 'info' && <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#F2C96B]" />}
            <span className="flex-1 leading-relaxed">{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Dismiss notification"
              className="opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Confirm Dialog */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={confirmState.options.title}
        >
          <div className="max-w-md w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] text-[#2A070C] dark:text-[#F5F1EA] border border-[#D4A437]/50 shadow-2xl p-6 space-y-4">
            <h3 className="font-display text-xl text-[#8B0F1F] dark:text-[#F2C96B]">
              {confirmState.options.title}
            </h3>
            <p className="text-sm text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
              {confirmState.options.message}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleConfirmChoice(false)}
                className="px-4 py-2 rounded-md border border-[#D4A437]/45 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmChoice(true)}
                className={`px-4 py-2 rounded-md text-xs font-semibold text-[#FBF4E4] cursor-pointer ${
                  confirmState.options.destructive
                    ? 'bg-[#8B0F1F] hover:bg-[#6E0B18] border border-[#D4A437]'
                    : 'bg-[#1E7F74] hover:bg-[#17645b]'
                }`}
              >
                {confirmState.options.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
