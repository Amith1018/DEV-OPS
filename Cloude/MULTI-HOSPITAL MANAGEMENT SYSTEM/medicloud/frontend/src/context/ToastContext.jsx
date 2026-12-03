import React, { createContext, useCallback, useState } from 'react';
import { X } from 'lucide-react';

export const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4200) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div className="mc-toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`mc-toast mc-toast-${t.type}`}>
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              aria-label="Close notification"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
