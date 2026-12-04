import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';

const ToastContext = createContext(null);
const ICONS = { success: FiCheckCircle, error: FiAlertCircle, info: FiInfo };
const ICON_COLOR = { success: 'text-[#6ee7a0]', error: 'text-[#ffa4a4]', info: 'text-sky' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (message, type = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t.slice(-2), { id, message, type }]);
      setTimeout(() => dismiss(id), 3500);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      success: (m) => show(m, 'success'),
      error: (m) => show(m, 'error'),
      info: (m) => show(m, 'info'),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-[80px] z-[1000] flex flex-col items-center gap-2 sm:left-auto sm:right-5 sm:bottom-5 sm:items-end print:hidden" role="status" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div key={t.id} className="pointer-events-auto flex w-full max-w-[380px] animate-toast items-center gap-2.5 rounded-xl bg-navy py-[11px] pr-2.5 pl-3.5 text-[12.5px] text-white shadow-pop">
              <Icon aria-hidden className={`shrink-0 text-[17px] ${ICON_COLOR[t.type]}`} />
              <span className="flex-1">{t.message}</span>
              <button type="button" className="grid border-0 bg-transparent p-1 text-white/65" onClick={() => dismiss(t.id)} aria-label="Tutup notifikasi">
                <FiX />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
