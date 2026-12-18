const CURRENCY = process.env.EXPO_PUBLIC_CURRENCY ?? 'USD';

/** Server sends money in minor units (cents). */
export function money(minor: number): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: CURRENCY }).format(minor / 100);
}

export function distance(meters?: number): string {
  if (meters == null) return '';
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}
