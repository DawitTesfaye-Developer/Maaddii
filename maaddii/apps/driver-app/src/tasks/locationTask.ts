import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { api } from '../lib/api';   

export const LOCATION_TASK = 'maaddii-driver-location';

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.warn('[loc] task error', error);
    return;
  }
  const { locations } = data as { locations: Location.LocationObject[] };
  if (!locations?.length) return;

  const { latitude, longitude } = locations[0].coords;
  try {
    await api.post('/rider/location', { lat: latitude, lng: longitude });
  } catch (e) {
    console.warn('[loc] post failed', e);
  }
});

export async function startLocationTracking(): Promise<boolean> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return false;

  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.status !== 'granted') {
    console.warn('[loc] background permission denied');
  }

  const already = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
  if (already) return true;

  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: 15_000,
    distanceInterval: 30,
    foregroundService: {
      notificationTitle: 'Maaddii Driver',
      notificationBody: 'You are online and receiving orders.',
    },
  });
  return true;
}

export async function stopLocationTracking(): Promise<void> {
  const already = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
  if (already) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK).catch(() => {});
  }
}