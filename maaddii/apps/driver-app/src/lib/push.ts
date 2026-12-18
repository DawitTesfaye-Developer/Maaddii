import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from './api';

// How notifications appear when app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const ask = await Notifications.requestPermissionsAsync();
    if (ask.status !== 'granted') {
      console.log('[push] permission denied');
      return null;
    }
  }

  // Android channel — high priority, sound
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('maaddii-orders', {
      name: 'Delivery offers',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 500, 250, 500],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }

  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  if (!projectId) {
    console.log('[push] EXPO_PUBLIC_EAS_PROJECT_ID not set — skipping');
    return null;
  }

  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await api.post('/push/register', { token, platform: Platform.OS });
    return token;
  } catch (e) {
    console.warn('[push] token failed', e);
    return null;
  }
}

export async function unregisterPushNotifications(): Promise<void> {
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  if (!projectId) return;
  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await api.post('/push/unregister', { token }).catch(() => {});
  } catch {}
}