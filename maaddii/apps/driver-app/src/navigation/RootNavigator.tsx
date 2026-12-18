import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, ActivityIndicator } from 'react-native';
import { Home, Wallet, History, User } from 'lucide-react-native';

import { useAuth } from '../contexts/AuthContext';
import PhoneScreen from '../screens/auth/PhoneScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import HomeScreen from '../screens/HomeScreen';
import ActiveDeliveryScreen from '../screens/ActiveDeliveryScreen';
import EarningsScreen from '../screens/EarningsScreen';
import HistoryScreen from '../screens/HistoryScreen';
import ProfileScreen from '../screens/ProfileScreen';

export type AuthStackParamList = {
  Phone: undefined;
  Otp: { phone: string; debugCode?: string };
};

export type AppStackParamList = {
  Tabs: undefined;
  ActiveDelivery: undefined;
};

export type AppTabsParamList = {
  Home: undefined;
  Earnings: undefined;
  History: undefined;
  Profile: undefined;
};

const Auth = createNativeStackNavigator<AuthStackParamList>();
const App = createNativeStackNavigator<AppStackParamList>();
const Tabs = createBottomTabNavigator<AppTabsParamList>();

const BRAND = '#E53E3E';
const INACTIVE = '#94A3B8';

function TabsNavigator() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: BRAND,
        tabBarInactiveTintColor: INACTIVE,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#F1F5F9',
          borderTopWidth: 1,
          paddingTop: 6,
          paddingBottom: 6,
          height: 68,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <Home size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="Earnings"
        component={EarningsScreen}
        options={{
          title: 'Earnings',
          tabBarIcon: ({ color, size }) => (
            <Wallet size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="History"
        component={HistoryScreen}
        options={{
          title: 'History',
          tabBarIcon: ({ color, size }) => (
            <History size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <User size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
    </Tabs.Navigator>
  );
}

export default function RootNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F8FAFC',
        }}
      >
        <ActivityIndicator size="large" color={BRAND} />
        <Text style={{ color: '#64748B', marginTop: 12, fontSize: 14 }}>
          Loading…
        </Text>
      </View>
    );
  }

  if (!user) {
    return (
      <Auth.Navigator>
        <Auth.Screen
          name="Phone"
          component={PhoneScreen}
          options={{ headerShown: false }}
        />
        <Auth.Screen
          name="Otp"
          component={OtpScreen}
          options={{
            title: 'Verify',
            headerBackTitle: 'Back',
            headerStyle: { backgroundColor: '#FFFFFF' },
            headerTitleStyle: { fontWeight: '700', color: '#0F172A' },
            headerTintColor: BRAND,
          }}
        />
      </Auth.Navigator>
    );
  }

  return (
    <App.Navigator screenOptions={{ headerShown: false }}>
      <App.Screen name="Tabs" component={TabsNavigator} />
      <App.Screen
        name="ActiveDelivery"
        component={ActiveDeliveryScreen}
        options={{
          headerShown: true,
          title: 'Active delivery',
          presentation: 'card',
          animation: 'slide_from_right',
          headerStyle: { backgroundColor: '#FFFFFF' },
          headerTitleStyle: { fontWeight: '700', color: '#0F172A' },
          headerTintColor: BRAND,
          headerBackTitle: 'Back',
        }}
      />
    </App.Navigator>
  );
}