import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';

// All colors come from the site's design tokens (CSS variables in index.css),
// so the admin follows the same theme as the public site.

export function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

export const inputClass =
  'w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--ember)] focus:ring-1 focus:ring-[var(--ember)]';

const buttonStyles = {
  primary: 'bg-[var(--ember)] text-white hover:bg-[var(--ember-strong)]',
  secondary: 'border border-[var(--line-strong)] text-[var(--text)] hover:bg-[var(--surface-2)]',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  ghost: 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]'
};

export function Button({ variant = 'primary', size = 'md', loading, className, children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'sm' ? 'min-h-[36px] sm:min-h-0 px-2.5 py-1.5 text-xs' : 'min-h-[42px] sm:min-h-0 px-4 py-2 text-sm',
        buttonStyles[variant],
        className
      )}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Card({ title, actions, children, className }) {
  return (
    <section className={cx('rounded-xl border border-[var(--line)] bg-[var(--surface)]', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--text)]">{title}</h3>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-[var(--muted)]">{hint}</span>}
    </label>
  );
}

export function Badge({ tone = 'neutral', children }) {
  const tones = {
    neutral: 'bg-[var(--surface-2)] text-[var(--muted)]',
    good: 'bg-green-500/15 text-green-600',
    warn: 'bg-amber-500/15 text-amber-600',
    bad: 'bg-red-500/15 text-red-500',
    live: 'bg-[var(--ember)] text-white'
  };
  return (
    <span className={cx('inline-block rounded-full px-2 py-0.5 text-xs font-semibold', tones[tone])}>
      {children}
    </span>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--muted)]">
      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> {label}
    </div>
  );
}

export function EmptyState({ title, hint }) {
  return (
    <div className="py-10 text-center">
      <p className="text-sm font-semibold text-[var(--text)]">{title}</p>
      {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
    </div>
  );
}

export function Modal({ title, onClose, children, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onMouseDown={onClose}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl border border-[var(--line)] bg-[var(--surface)] outline-none sm:rounded-2xl"
      >
        <header className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <h3 className="font-bold text-[var(--text)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded p-1 text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X className="w-5 h-5" />
          </button>
        </header>
        <div className="overflow-y-auto p-4">{children}</div>
        {footer && (
          <footer className="flex justify-end gap-2 border-t border-[var(--line)] px-4 py-3">{footer}</footer>
        )}
      </div>
    </div>
  );
}

export function Checkbox({ checked, indeterminate = false, onChange, disabled, 'aria-label': ariaLabel }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={ariaLabel}
      className="h-4 w-4 cursor-pointer rounded accent-[var(--ember)] disabled:cursor-not-allowed disabled:opacity-50"
    />
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onCancel, loading, loadingText }) {
  return (
    <Modal
      title={title}
      onClose={() => { if (!loading) onCancel(); }}
      footer={
        <>
          <Button variant="secondary" disabled={loading} onClick={onCancel}>Cancel</Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="flex gap-3">
        <AlertTriangle className="w-5 h-5 shrink-0 text-red-500" aria-hidden="true" />
        <div className="space-y-2">
          <p className="text-sm text-[var(--text)]">{message}</p>
          {loading && (
            <div role="status" className="flex items-center gap-2 text-xs font-semibold text-[var(--muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--ember)]" aria-hidden="true" />
              <span>{loadingText || 'Processing…'}</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

const ToastContext = createContext({ notify: () => {} });
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const notify = useCallback((type, text) => {
    setToast({ type, text, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={cx(
            'fixed bottom-4 right-4 z-[60] flex max-w-sm items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-lg',
            toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'
          )}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.text}
        </div>
      )}
    </ToastContext.Provider>
  );
}
