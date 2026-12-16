import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

const VISIBLE_MS = 4000;

type ShowToast = (message: string) => void;

const ToastContext = createContext<ShowToast | null>(null);

/** Shows one short message at the bottom of the window. A new message replaces the old one. */
export function ToastProvider({ children }: { children: ReactNode }) {
  // An object, so showing the same words twice restarts the timer.
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const show = useCallback<ShowToast>((message) => setToast({ message }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Always on the page, because screen readers only announce changes inside an existing region. */}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-10 flex justify-center">
        {toast && (
          <p className="rounded-md border border-line-strong bg-surface-cardHover px-4 py-2.5 font-semibold shadow-lg">
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast needs a ToastProvider above it');
  return show;
}
