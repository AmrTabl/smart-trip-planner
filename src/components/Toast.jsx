import { useEffect } from 'react';

const STYLES = {
  error: 'bg-red-800 text-white',
  success: 'bg-green-800 text-white',
  info: 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900',
};

// Auto-dismissing notification; the timer is cleaned up on change/unmount
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  return (
    <div aria-live="assertive" className="fixed bottom-4 right-4 z-50">
      {toast && (
        <div
          role="status"
          className={`flex items-center gap-3 rounded px-4 py-2 shadow ${STYLES[toast.type]}`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            className="font-bold underline"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
