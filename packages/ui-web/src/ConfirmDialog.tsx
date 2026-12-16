import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './Button';

export interface ConfirmDialogProps {
  open: boolean;
  /** The question, e.g. "Approve 20 requests?". */
  title: string;
  /** What will happen, in a sentence or two. */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  /** Cancel button or Esc. */
  onCancel: () => void;
}

/**
 * Asks before an action that cannot be undone. It is the browser's own dialog, which blocks the page
 * behind it, closes on Esc and puts the focus back afterwards. Cancel comes first, so it gets the
 * focus and pressing Enter by accident changes nothing.
 */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { open, title, children, confirmLabel, cancelLabel, onConfirm, onCancel } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onCancel={onCancel}
      className="m-auto w-full max-w-md rounded-xl border border-line-strong bg-surface-raised p-5.5 text-sm whitespace-normal text-ink-primary backdrop:bg-surface-sidebar/75"
    >
      <h2 id={`${id}-title`} className="font-display text-lg font-semibold">
        {title}
      </h2>
      <div id={`${id}-text`} className="mt-2 text-ink-secondary">
        {children}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onCancel}>{cancelLabel}</Button>
        <Button variant="urgent" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
