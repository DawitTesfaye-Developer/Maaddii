import Echo from 'laravel-echo';
import Pusher from 'pusher-js/react-native';
import { BASE_URL } from './api';

(globalThis as any).Pusher = Pusher;

let echo: any = null;

/** One shared WebSocket connection (Laravel Reverb speaks the Pusher protocol). */
export function getEcho(token: string) {
  if (echo) return echo;

  const scheme = process.env.EXPO_PUBLIC_REVERB_SCHEME ?? 'http';
  const port = Number(process.env.EXPO_PUBLIC_REVERB_PORT ?? 8080);

  echo = new (Echo as any)({
    broadcaster: 'reverb',
    key: process.env.EXPO_PUBLIC_REVERB_KEY,
    wsHost: process.env.EXPO_PUBLIC_REVERB_HOST,
    wsPort: port,
    wssPort: port,
    forceTLS: scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${BASE_URL}/api/broadcasting/auth`,
    auth: { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } },
  });
  return echo;
}

export function resetEcho() {
  echo?.disconnect();
  echo = null;
}
