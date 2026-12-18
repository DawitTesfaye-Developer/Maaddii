import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// ══════════════════════════════════════════════════════════════
// HARDCODED URL — bypasses every EXPO_PUBLIC_* env var issue
// If the phone cannot reach this IP, OTP will never work
// ══════════════════════════════════════════════════════════════
const API_URL = 'http://192.168.8.118:8000/api/v1';

console.log('[API] ═══════════════════════════════════');
console.log('[API] Base URL:', API_URL);
console.log('[API] ═══════════════════════════════════');

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20_000,
});

api.interceptors.request.use(async (c) => {
  console.log('[API] →', c.method?.toUpperCase(), `${c.baseURL}${c.url}`);
  const token = await SecureStore.getItemAsync('maaddii_token');
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});

api.interceptors.response.use(
  (r) => {
    console.log('[API] ←', r.status, r.config.url);
    return r;
  },
  async (err) => {
    console.log('[API] ✗', err.code ?? 'NO_CODE', '|', err.message, '|', err.config?.url ?? 'NO_URL');
    if (err.response?.status === 401) {
      await SecureStore.deleteItemAsync('maaddii_token');
    }
    return Promise.reject(err);
  }
);