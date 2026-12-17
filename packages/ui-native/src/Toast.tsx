import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';

const VISIBLE_MS = 4000;

type ShowToast = (message: string) => void;

const ToastContext = createContext<ShowToast | null>(null);

/** Shows one short message above the tab bar. A new message replaces the old one. */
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
      {toast && (
        <View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          className="absolute inset-x-4 bottom-28 items-center"
        >
          <Text
            accessibilityRole="alert"
            className="rounded-md border border-line-strong bg-surface-cardHover px-4 py-2.5 text-center font-semibold text-sm text-ink-primary"
          >
            {toast.message}
          </Text>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast needs a ToastProvider above it');
  return show;
}
