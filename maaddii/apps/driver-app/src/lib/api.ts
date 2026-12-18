import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://192.168.8.118:8000/api/v1';

export const api = axios.create({ baseURL: API_URL, timeout: 20_000 });

api.interceptors.request.use(async (c) => {
  const token = await SecureStore.getItemAsync('maaddii_driver_token');
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401) {
      await SecureStore.deleteItemAsync('maaddii_driver_token');
    }
    return Promise.reject(err);
  }
);