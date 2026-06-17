import React, { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext({
  notify: () => {},
});

export const useToast = () => useContext(ToastContext);

const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((current) => [
      ...current,
      {
        id,
        message,
        type,
      },
    ]);

    window.setTimeout(() => {
      setToasts((current) =>
        current.filter((toast) => toast.id !== id)
      );
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="fixed right-4 top-20 z-[70] space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-lg border px-4 py-3 text-sm shadow-xl ${
              toast.type === 'error'
                ? 'border-rose-500/30 bg-rose-500/15 text-rose-100'
                : toast.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-100'
                  : 'border-cyan-500/30 bg-cyan-500/15 text-cyan-100'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export default ToastProvider;
