import * as Notifications from 'expo-notifications';
import { api } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

/** Ask permission and send the device's FCM token to the backend. Safe to call after every login. */
export async function registerForPush() {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    const token = (await Notifications.getDevicePushTokenAsync()).data;
    if (typeof token === 'string') {
      await api('/me', { method: 'PATCH', body: { fcm_token: token } });
    }
  } catch {
    // push is optional; the app works without it (WebSockets still update the UI)
  }
}
