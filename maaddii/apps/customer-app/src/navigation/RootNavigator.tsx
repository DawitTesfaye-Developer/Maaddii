import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import RateScreen from '../screens/RateScreen';
import PhoneScreen from '../screens/auth/PhoneScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import HomeScreen from '../screens/HomeScreen';
import MerchantScreen from '../screens/MerchantScreen';
import CartScreen from '../screens/CartScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import TrackingScreen from '../screens/TrackingScreen';
import OrdersScreen from '../screens/OrdersScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { Home, Receipt, User } from 'lucide-react-native';

export type AuthStackParamList = {
  Phone: undefined;
  Otp: { phone: string; debugCode?: string };
  Checkout: { pickedAddress?: any; appliedPromo?: any } | undefined;
};

export type AppStackParamList = {
  Tabs: undefined;
  Merchant: { merchantId: number };
  Cart: undefined;
  Checkout: undefined;
  Tracking: { orderId: number };
  Rate: { orderId: string };            // ← new
};

const Auth = createNativeStackNavigator<AuthStackParamList>();
const App = createNativeStackNavigator<AppStackParamList>();
const Tabs = createBottomTabNavigator();

function TabsNavigator() {
  return (

<Tabs.Navigator
  screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: '#E53E3E',
    tabBarInactiveTintColor: '#94A3B8',
    tabBarStyle: {
      backgroundColor: '#FFFFFF',
      borderTopColor: '#F1F5F9',
      paddingTop: 4,
      height: 64,
    },
    tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  }}
>
  <Tabs.Screen
    name="Home"
    component={HomeScreen}
    options={{
      title: 'Discover',
      tabBarIcon: ({ color, size }) => <Home size={size} color={color} strokeWidth={1.75} />,
    }}
  />
  <Tabs.Screen
    name="MyOrders"
    component={OrdersScreen}
    options={{
      title: 'Orders',
      tabBarIcon: ({ color, size }) => <Receipt size={size} color={color} strokeWidth={1.75} />,
    }}
  />
  <Tabs.Screen
    name="Profile"
    component={ProfileScreen}
    options={{
      title: 'Profile',
      tabBarIcon: ({ color, size }) => <User size={size} color={color} strokeWidth={1.75} />,
    }}
  />
</Tabs.Navigator>
  );
}

export default function RootNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Loading…</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <Auth.Navigator>
        <Auth.Screen name="Phone" component={PhoneScreen} options={{ headerShown: false }} />
        <Auth.Screen name="Otp" component={OtpScreen} options={{ title: 'Verify' }} />
      </Auth.Navigator>
    );
  }

  return (
    <App.Navigator>
      <App.Screen name="Tabs" component={TabsNavigator} options={{ headerShown: false }} />
      <App.Screen name="Merchant" component={MerchantScreen} options={{ title: '' }} />
      <App.Screen name="Cart" component={CartScreen} options={{ title: 'Your cart' }} />
      <App.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Checkout' }} />
      <App.Screen name="Tracking" component={TrackingScreen} options={{ headerShown: false }} />
      <App.Screen name="Rate" component={RateScreen} options={{ title: 'Rate your order' }} />
    </App.Navigator>
  );
}