import { useAuth } from '../store/auth';

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000';

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) {
    super(message);
  }
}

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

export async function api<T>(path: string, { method = 'GET', body, headers = {} }: Options = {}): Promise<T> {
  const token = useAuth.getState().token;

  const res = await fetch(`${BASE_URL}/api/v1${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && token) {
    useAuth.getState().clear(); // token revoked/expired -> back to login
  }
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = data.errors ? (Object.values(data.errors)[0] as string[])[0] : undefined;
    throw new ApiError(res.status, first ?? data.message ?? 'Something went wrong', data.errors);
  }
  return data as T;
}
