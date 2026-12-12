import { useId } from 'react';
import { useDialog } from '../utils/helpers';

// Confirmation for destructive actions: focus is trapped and ESC cancels
export default function ConfirmDialog({
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}) {
  const ref = useDialog(onCancel);
  const id = useId();
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60">
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={id}
        className="w-full max-w-sm rounded bg-white p-5 dark:bg-slate-800"
      >
        <p id={id} className="mb-4 font-medium">
          {message}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
