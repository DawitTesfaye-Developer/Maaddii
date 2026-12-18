import React from 'react';
import clsx from 'clsx';
import { STATUS_COLORS } from '../lib/constants';

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-slate-500 text-sm">
      <div className="w-4 h-4 border-2 border-slate-300 border-t-brand rounded-full animate-spin" />
      {label}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="py-16 text-center">
      <div className="text-4xl mb-2">📭</div>
      <div className="font-semibold text-slate-700">{title}</div>
      {description && <div className="text-sm text-slate-500 mt-1">{description}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="py-16 text-center">
      <div className="text-3xl mb-2">⚠️</div>
      <div className="font-semibold text-slate-700">Failed to load</div>
      <div className="text-sm text-slate-500 mt-1">{message}</div>
      {onRetry && <button onClick={onRetry} className="btn-ghost mt-4">Retry</button>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={clsx('badge', STATUS_COLORS[status] ?? 'bg-slate-100 text-slate-700')}>{status}</span>;
}

export function KpiCard({
  label, value, hint, accent,
}: { label: string; value: string | number; hint?: string; accent?: string }) {
  return (
    <div className="card p-5">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className={clsx('text-3xl font-bold mt-1', accent ?? 'text-ink')}>{value}</div>
      {hint && <div className="text-xs text-slate-500 mt-1">{hint}</div>}
    </div>
  );
}

export function Pagination({ page, lastPage, onPrev, onNext }: {
  page: number; lastPage: number; onPrev: () => void; onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-between mt-4 text-sm">
      <div>Page {page} of {lastPage || 1}</div>
      <div className="flex gap-2">
        <button className="btn-ghost" disabled={page <= 1} onClick={onPrev}>Previous</button>
        <button className="btn-ghost" disabled={page >= lastPage} onClick={onNext}>Next</button>
      </div>
    </div>
  );
}

export function Modal({ open, title, onClose, children, footer }: {
  open: boolean; title: string; onClose: () => void;
  children: React.ReactNode; footer?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3 border-b flex items-center justify-between">
          <h3 className="font-semibold text-ink">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="px-5 py-3 border-t bg-slate-50 rounded-b-xl flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}