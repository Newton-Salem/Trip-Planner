import { useEffect } from 'react';

const STYLES = {
  error: 'bg-red-800 text-white',
  success: 'bg-green-800 text-white',
  info: 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900',
};

function Toast({ toast, onClose }) {
  // Hide the toast after 4 seconds. The cleanup stops the timer if the toast changes.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`fixed right-4 bottom-4 z-50 flex max-w-sm items-start gap-3 rounded p-3 shadow-lg ${STYLES[toast.type]}`}
    >
      <p>{toast.message}</p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={onClose}
        className="font-bold"
      >
        ✕
      </button>
    </div>
  );
}

export default Toast;
