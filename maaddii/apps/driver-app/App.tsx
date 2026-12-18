import { useEffect } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';
import { registerForPushNotifications } from './src/lib/push';
import './src/tasks/locationTask';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, retry: 1 } },
});

// Plain ref object — NO hook, safe at module level
const navigationRef: { current: NavigationContainerRef<any> | null } = { current: null };

function navigateFromPayload(data: any) {
  if (!data) return;
  const orderId = data.order_id ? Number(data.order_id) : null;
  if (!orderId) return;

  if (!navigationRef.current?.isReady()) {
    setTimeout(() => navigateFromPayload(data), 300);
    return;
  }

  const type = data.type ?? 'order_assigned';
  if (type === 'order_assigned') {
    navigationRef.current.navigate('Tabs', { screen: 'Home' });
  } else if (type === 'order_status') {
    navigationRef.current.navigate('ActiveDelivery');
  }
}

function AppRoutes() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => registerForPushNotifications().catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, [user]);

  useEffect(() => {
    const tapSub = Notifications.addNotificationResponseReceivedListener((response) => {
      navigateFromPayload(response.notification.request.content.data);
    });

    (async () => {
      const last = await Notifications.getLastNotificationResponseAsync();
      if (last) navigateFromPayload(last.notification.request.content.data);
    })();

    return () => tapSub.remove();
  }, []);

  return (
    <NavigationContainer ref={navigationRef}>
      <StatusBar style="dark" />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </QueryClientProvider>
  );
}