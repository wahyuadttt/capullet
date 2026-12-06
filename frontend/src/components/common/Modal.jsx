import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiX, FiTrash2, FiHelpCircle } from 'react-icons/fi';
import { btn, cn, iconBtn } from '../../utils/ui';

const SIZES = { sm: 'sm:max-w-[400px]', md: 'sm:max-w-[520px]', lg: 'sm:max-w-[720px]' };

/** Modal: bottom sheet di mobile, dialog di tengah layar mulai 600px. */
export function Modal({ open, title, onClose, children, footer, size = 'md' }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current?.();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('overflow-hidden');
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('overflow-hidden');
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[900] grid animate-fade place-items-end bg-[#1e2931]/50 sm:place-items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        className={cn(
          'flex max-h-[92vh] w-full animate-sheet flex-col rounded-t-[20px] bg-white shadow-pop outline-none sm:animate-pop sm:rounded-[20px]',
          SIZES[size],
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={panelRef}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line-3 px-4 pt-4 pb-3">
          <h2 className="text-base font-extrabold">{title}</h2>
          <button type="button" className={iconBtn('rounded-[10px]')} onClick={onClose} aria-label="Tutup">
            <FiX />
          </button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line-3 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] sm:justify-end [&>a]:flex-1 [&>button]:flex-1 sm:[&>a]:flex-none sm:[&>button]:min-w-[110px] sm:[&>button]:flex-none">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Dialog konfirmasi bergaya SweetAlert (sesuai desain Figma). */
export function ConfirmDialog({ open, title = 'Ya, lanjutkan', message, confirmText = 'Hapus', onConfirm, onClose, danger = true, icon }) {
  const [busy, setBusy] = useState(false);
  const panelRef = useRef(null);
  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);
  if (!open) return null;
  const Icon = icon || (danger ? FiTrash2 : FiHelpCircle);
  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };
  return createPortal(
    <div
      className="fixed inset-0 z-[950] grid animate-fade place-items-center bg-[#1e2931]/50 p-6"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose?.()}
    >
      <div className="w-full max-w-[340px] animate-pop rounded-[20px] bg-white shadow-pop outline-none" role="alertdialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panelRef}>
        <div className="flex flex-col items-center gap-2 px-5 pt-6 pb-2 text-center">
          <span className={cn('mb-1 grid size-14 place-items-center rounded-full text-[26px]', danger ? 'bg-danger-soft text-danger' : 'bg-sky-soft text-link')}>
            <Icon />
          </span>
          <h2 className="text-base font-extrabold">{title}</h2>
          {message && <p className="text-[12.5px] text-muted">{message}</p>}
        </div>
        <div className="flex gap-2 px-5 pt-4 pb-5">
          <button type="button" className={btn('soft', 'md', 'flex-1')} onClick={onClose} disabled={busy}>
            Batal
          </button>
          <button type="button" className={btn(danger ? 'danger' : 'dark', 'md', 'flex-1')} onClick={handleConfirm} disabled={busy}>
            {busy ? 'Memproses…' : confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
