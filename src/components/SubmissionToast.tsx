import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, RefreshCw, X } from 'lucide-react';

export type SubmissionToastState = 'pending' | 'success' | 'error';

interface ToastData {
  id: number;
  state: SubmissionToastState;
  message: string;
}

interface SubmissionToastContextValue {
  showToast: (state: SubmissionToastState, message: string, autoDismissMs?: number) => number;
  updateToast: (
    id: number,
    state: SubmissionToastState,
    message: string,
    autoDismissMs?: number
  ) => void;
  dismissToast: (id?: number) => void;
}

const SubmissionToastContext = createContext<SubmissionToastContextValue | null>(null);

export function SubmissionToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [toast, setToast] = useState<ToastData | null>(null);
  const timerRef = useRef<number | null>(null);
  const counterRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleDismiss = useCallback(
    (id: number, autoDismissMs?: number) => {
      clearTimer();
      if (autoDismissMs && autoDismissMs > 0) {
        timerRef.current = window.setTimeout(() => {
          setToast((curr) => (curr && curr.id === id ? null : curr));
        }, autoDismissMs);
      }
    },
    [clearTimer]
  );

  const showToast = useCallback(
    (state: SubmissionToastState, message: string, autoDismissMs?: number): number => {
      const nextId = ++counterRef.current;
      setToast({ id: nextId, state, message });
      scheduleDismiss(nextId, autoDismissMs);
      return nextId;
    },
    [scheduleDismiss]
  );

  const updateToast = useCallback(
    (id: number, state: SubmissionToastState, message: string, autoDismissMs?: number) => {
      setToast((curr) => {
        // Always update if matching or if no newer toast replaced it
        if (curr && curr.id > id) return curr;
        return { id, state, message };
      });
      scheduleDismiss(id, autoDismissMs);
    },
    [scheduleDismiss]
  );

  const dismissToast = useCallback(
    (id?: number) => {
      clearTimer();
      setToast((curr) => {
        if (!curr) return null;
        if (id !== undefined && curr.id !== id) return curr;
        return null;
      });
    },
    [clearTimer]
  );

  useEffect(() => clearTimer, [clearTimer]);

  return (
    <SubmissionToastContext.Provider value={{ showToast, updateToast, dismissToast }}>
      {children}
      {toast && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="status"
              aria-live="polite"
              data-toast-state={toast.state}
              className="fixed end-4 top-20 z-[110] w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-navy/15 bg-white shadow-[0_18px_50px_rgba(12,49,101,0.24)] sm:end-5 sm:top-24"
            >
              <div className="flex items-start gap-3 p-4">
                {toast.state === 'pending' ? (
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-tint text-navy">
                    <RefreshCw
                      className="h-4 w-4 animate-spin"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  </span>
                ) : toast.state === 'success' ? (
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
                    <CheckCircle2 className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                ) : (
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-navy">
                    <AlertCircle className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                )}

                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="break-words text-sm font-bold leading-snug text-navy">
                    {toast.message}
                  </p>
                </div>

                {toast.state !== 'pending' ? (
                  <button
                    type="button"
                    onClick={() => dismissToast(toast.id)}
                    aria-label={t('events.detail.close')}
                    className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-lg text-body hover:bg-navy-tint/60 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <X className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {/* Bottom animated loading / completion bar */}
              <div className="h-1.5 w-full overflow-hidden bg-navy-tint">
                {toast.state === 'pending' ? (
                  <div className="ekc-progress-indeterminate h-full w-2/5 rounded-full bg-accent" />
                ) : toast.state === 'success' ? (
                  <div className="h-full w-full bg-navy transition-all duration-300" />
                ) : (
                  <div className="h-full w-full bg-accent transition-all duration-300" />
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </SubmissionToastContext.Provider>
  );
}

export function useSubmissionToast(): SubmissionToastContextValue {
  const ctx = useContext(SubmissionToastContext);
  if (!ctx) {
    throw new Error('useSubmissionToast must be used inside SubmissionToastProvider');
  }
  return ctx;
}
