import { format } from 'date-fns';

export const fmtMoney = (v: number | string | null | undefined): string => {
  const n = typeof v === 'string' ? parseFloat(v) : Number(v ?? 0);
  return `${n.toLocaleString('en-ET', { maximumFractionDigits: 2 })} ETB`;
};
export const fmtNumber = (v: number | string | null | undefined): string =>
  Number(v ?? 0).toLocaleString('en-ET');
export const fmtDate = (iso: string | null | undefined): string =>
  iso ? format(new Date(iso), 'MMM d, HH:mm') : '—';
export const promptReason = (title: string): string | null => {
  const v = window.prompt(title);
  if (!v || v.trim().length < 5) {
    if (v !== null) alert('Reason must be at least 5 characters.');
    return null;
  }
  return v.trim();
};