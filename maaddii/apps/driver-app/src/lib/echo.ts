import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import * as SecureStore from 'expo-secure-store';

declare global { var Pusher: any }
globalThis.Pusher = Pusher;

export async function createEcho() {
  const token = await SecureStore.getItemAsync('maaddii_driver_token');
  return new Echo({
    broadcaster: 'reverb',
    key: process.env.EXPO_PUBLIC_REVERB_APP_KEY,
    wsHost: process.env.EXPO_PUBLIC_REVERB_HOST,
    wsPort: Number(process.env.EXPO_PUBLIC_REVERB_PORT),
    forceTLS: false,
    enabledTransports: ['ws'],
    authEndpoint: `${process.env.EXPO_PUBLIC_API_URL}/broadcasting/auth`,
    auth: { headers: { Authorization: `Bearer ${token}` } },
  });
}