import React from 'react';
import clsx from 'clsx';

/* ─────────────────────────────────────────────────────────────
 * Spinner — inline loading indicator
 * ───────────────────────────────────────────────────────────── */

export function Spinner({ label = 'Loading…', size = 'md' }: {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims = { sm: 'w-3 h-3 border', md: 'w-4 h-4 border-2', lg: 'w-6 h-6 border-2' }[size];

  return (
    <div className="flex items-center gap-2 text-slate-500 text-sm">
      <div
        className={clsx(
          'border-slate-300 border-t-brand rounded-full animate-spin',
          dims,
        )}
      />
      {label && <span>{label}</span>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
 * CenteredSpinner — full-page loading state
 * ───────────────────────────────────────────────────────────── */

export function CenteredSpinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-24">
      <Spinner label={label} size="lg" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
 * EmptyState
 * ───────────────────────────────────────────────────────────── */

export function EmptyState({ title, description, icon = '📭' }: {
  title: string;
  description?: string;
  icon?: string;
}) {
  return (
    <div className="py-16 text-center">
      <div className="text-4xl mb-2">{icon}</div>
      <div className="font-semibold text-slate-700">{title}</div>
      {description && <div className="text-sm text-slate-500 mt-1">{description}</div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
 * ErrorState
 * ───────────────────────────────────────────────────────────── */

export function ErrorState({ message, onRetry }: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="py-16 text-center">
      <div className="text-3xl mb-2">⚠️</div>
      <div className="font-semibold text-slate-700">Failed to load</div>
      <div className="text-sm text-slate-500 mt-1">{message}</div>
      {onRetry && (
        <button onClick={onRetry} className="btn-ghost mt-4">
          Retry
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
 * StatusBadge — order status pill
 * ───────────────────────────────────────────────────────────── */

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-700',
  preparing: 'bg-blue-100 text-blue-700',
  ready_for_pickup: 'bg-violet-100 text-violet-700',
  rider_assigned: 'bg-cyan-100 text-cyan-700',
  picked_up: 'bg-emerald-100 text-emerald-700',
  delivered: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-emerald-200 text-emerald-900',
  cancelled: 'bg-red-100 text-red-700',
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_COLORS[status] ?? 'bg-slate-100 text-slate-700';
  return (
    <span className={clsx('badge capitalize', cls)}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────
 * Modal — accessible dialog
 * ───────────────────────────────────────────────────────────── */

export function Modal({ open, title, onClose, children, footer }: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3 border-b flex items-center justify-between">
          <h3 className="font-semibold text-ink">{title}</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
        {footer && (
          <div className="px-5 py-3 border-t bg-slate-50 rounded-b-xl flex justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}