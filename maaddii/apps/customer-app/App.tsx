import { useEffect, useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';
import { registerForPushNotifications } from './src/lib/push';
// @ts-ignore — this module is loaded for its registration side effect and has no declarations.
import './src/tasks/locationTask';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, retry: 1 } },
});

const navigationRef = useRef<NavigationContainerRef<any>>(null);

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
    // Navigate to Home; Home screen reads a modal-relevant flag and shows offer
    navigationRef.current.navigate('Tabs', { screen: 'Home' });
    // The Home screen listens on the rider channel; the offer will appear
  } else if (type === 'order_status') {
    navigationRef.current.navigate('ActiveDelivery');
  }
}

function AppRoutes() {
  const { user } = useAuth();
  const lastResponseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => registerForPushNotifications().catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, [user]);

  useEffect(() => {
    const tapSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const id = response.notification.request.identifier;
      if (lastResponseRef.current === id) return;
      lastResponseRef.current = id;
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