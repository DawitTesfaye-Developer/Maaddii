import clsx from 'clsx';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const TONES: Record<Tone, { bg: string; text: string; dot: string }> = {
  neutral: { bg: 'bg-slate-100',   text: 'text-slate-600',   dot: 'bg-slate-400' },
  success: { bg: 'bg-emerald-50',  text: 'text-emerald-700', dot: 'bg-emerald-500' },
  warning: { bg: 'bg-amber-50',    text: 'text-amber-700',   dot: 'bg-amber-500' },
  danger:  { bg: 'bg-red-50',      text: 'text-red-700',     dot: 'bg-red-500' },
  info:    { bg: 'bg-blue-50',     text: 'text-blue-700',    dot: 'bg-blue-500' },
};

export function Badge({
  tone = 'neutral',
  children,
  dot = true,
}: {
  tone?: Tone;
  children: React.ReactNode;
  dot?: boolean;
}) {
  const t = TONES[tone];
  return (
    <span className={clsx('badge', t.bg, t.text)}>
      {dot && <span className={clsx('badge-dot', t.dot)} />}
      {children}
    </span>
  );
}

/**
 * Map every order status to a tone — the ONE place.
 * Used by every page that renders a status badge.
 */
export function orderStatusTone(status: string): Tone {
  if (['delivered', 'completed'].includes(status)) return 'success';
  if (['cancelled'].includes(status)) return 'danger';
  if (['pending'].includes(status)) return 'warning';
  if (['confirmed', 'preparing', 'ready_for_pickup'].includes(status)) return 'info';
  if (['rider_assigned', 'picked_up'].includes(status)) return 'info';
  return 'neutral';
}