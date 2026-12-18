import { useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, Pressable, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import {
  Activity, Package, MapPin, ChevronRight, Wifi, WifiOff, Clock,
} from 'lucide-react-native';
import { api } from '../lib/api';
import { createEcho } from '../lib/echo';
import { startLocationTracking, stopLocationTracking } from '../tasks/locationTask';
import { useAuth } from '../contexts/AuthContext';
import AssignmentModal from '../components/AssignmentModal';
import { StatCard } from '../components/StatCard';
import type { AssignedOrder, ActiveOrder } from '../lib/types';

export default function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [online, setOnline] = useState(false);
  const [offer, setOffer] = useState<AssignedOrder | null>(null);
  const [toggling, setToggling] = useState(false);

  const { data: active, refetch: refetchActive, isRefetching } = useQuery<{ order: ActiveOrder | null }>({
    queryKey: ['active-order'],
    queryFn: () => api.get('/rider/orders/active').then((r) => r.data),
    refetchInterval: 30_000,
  });

  const { data: earnings, refetch: refetchEarnings } = useQuery({
    queryKey: ['earnings-today'],
    queryFn: () => api.get('/rider/me/earnings/today').then((r) => r.data),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    let echo: any;
    (async () => {
      const me = await api.get<{ user: any }>('/auth/profile');
      const riderId = (me.data.user as any).rider_id;
      if (!riderId) return;

      echo = await createEcho();
      echo.private(`rider.${riderId}`).listen('.OrderAssignedToRider', (e: AssignedOrder) => {
        setOffer(e);
      });
    })();
    return () => { if (echo) echo.disconnect(); };
  }, []);

  const toggleOnline = async (value: boolean) => {
    setToggling(true);
    try {
      if (value) {
        const ok = await startLocationTracking();
        if (!ok) {
          Alert.alert('Location required', 'Enable location to go online.');
          return;
        }
        await api.patch('/rider/availability', { available: true });
        setOnline(true);
      } else {
        await api.patch('/rider/availability', { available: false }).catch(() => {});
        await stopLocationTracking();
        setOnline(false);
      }
    } catch (e: any) {
      Alert.alert('Could not toggle', e.response?.data?.message ?? 'Try again');
    } finally {
      setToggling(false);
    }
  };

  const acceptOffer = async () => {
    if (!offer) return;
    try {
      await api.post(`/rider/orders/${offer.order_id}/accept`);
      setOffer(null);
      qc.invalidateQueries({ queryKey: ['active-order'] });
      navigation.navigate('ActiveDelivery');
    } catch (e: any) {
      Alert.alert('Failed', e.response?.data?.message ?? 'Try again');
    }
  };

  const declineOffer = async () => {
    if (!offer) return;
    await api.post(`/rider/orders/${offer.order_id}/decline`).catch(() => {});
    setOffer(null);
  };

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: '#F8FAFC' }}
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => { refetchActive(); refetchEarnings(); }}
            tintColor="#E53E3E"
          />
        }
      >
        {/* Header */}
        <View style={{ paddingHorizontal: 20, paddingTop: 56, paddingBottom: 20 }}>
          <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '500' }}>Welcome back,</Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: '#0F172A', marginTop: 2, letterSpacing: -0.5 }}>
            {user?.name?.split(' ')[0] ?? 'Rider'}
          </Text>
        </View>

        {/* Online toggle card */}
        <View style={{ paddingHorizontal: 20 }}>
          <Pressable
            onPress={() => toggleOnline(!online)}
            disabled={toggling}
            style={{
              backgroundColor: online ? '#059669' : '#FFFFFF',
              borderRadius: 20,
              padding: 20,
              borderWidth: 1,
              borderColor: online ? '#059669' : '#F1F5F9',
              shadowColor: online ? '#059669' : '#0F172A',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: online ? 0.25 : 0.04,
              shadowRadius: 12,
              elevation: online ? 4 : 1,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  {online ? (
                    <Wifi size={20} color="#FFFFFF" strokeWidth={2} />
                  ) : (
                    <WifiOff size={20} color="#64748B" strokeWidth={2} />
                  )}
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: '800',
                      color: online ? '#FFFFFF' : '#0F172A',
                      letterSpacing: -0.3,
                    }}
                  >
                    {online ? 'You are online' : 'Go online'}
                  </Text>
                </View>
                <Text style={{ fontSize: 13, color: online ? 'rgba(255,255,255,0.85)' : '#64748B' }}>
                  {online ? 'Receiving delivery requests' : 'Tap to start earning'}
                </Text>
              </View>
              {toggling && <ActivityIndicator color={online ? '#FFFFFF' : '#E53E3E'} />}
            </View>
          </Pressable>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 16 }}>
          <StatCard
            icon={Activity}
            label="Today"
            value={earnings?.today?.toFixed(0) ?? '0'}
            unit="ETB"
            tone="success"
          />
          <StatCard
            icon={Package}
            label="Deliveries"
            value={earnings?.deliveries_today ?? 0}
          />
        </View>

        {/* Active order */}
        {active?.order && (
          <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            <Pressable
              onPress={() => navigation.navigate('ActiveDelivery')}
              style={{
                backgroundColor: '#0F172A',
                borderRadius: 20,
                padding: 20,
                shadowColor: '#0F172A',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.2,
                shadowRadius: 16,
                elevation: 6,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <View
                  style={{
                    backgroundColor: '#E53E3E',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.8 }}>
                    ACTIVE DELIVERY
                  </Text>
                </View>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>
                  #{active.order.order_number}
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <MapPin size={16} color="#94A3B8" strokeWidth={1.75} />
                <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '500', flex: 1 }} numberOfLines={1}>
                  {active.order.delivery_address_snapshot.landmark}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(255,255,255,0.08)',
                  paddingTop: 14,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#94A3B8' }}>
                  Tap to continue
                </Text>
                <ChevronRight size={18} color="#E53E3E" strokeWidth={2} />
              </View>
            </Pressable>
          </View>
        )}

        {/* Waiting state */}
        {!active?.order && online && (
          <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 20,
                padding: 32,
                alignItems: 'center',
                borderWidth: 1.5,
                borderColor: '#E2E8F0',
                borderStyle: 'dashed',
              }}
            >
              <ActivityIndicator size="large" color="#E53E3E" />
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#0F172A', marginTop: 16 }}>
                Looking for orders…
              </Text>
              <Text style={{ fontSize: 13, color: '#64748B', marginTop: 6, textAlign: 'center' }}>
                Stay in high-demand areas for faster requests.
              </Text>
            </View>
          </View>
        )}

        {/* Offline hint */}
        {!online && (
          <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            <View
              style={{
                backgroundColor: '#FEF3C7',
                borderRadius: 16,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                borderWidth: 1,
                borderColor: '#FDE68A',
              }}
            >
              <Clock size={20} color="#B45309" strokeWidth={1.75} />
              <Text style={{ fontSize: 13, color: '#78350F', fontWeight: '500', flex: 1 }}>
                Turn online to start receiving delivery requests.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <AssignmentModal
        order={offer ? { ...offer, order_id: String(offer.order_id) } : null}
        onAccept={acceptOffer}
        onDecline={declineOffer}
        onTimeout={declineOffer}
      />
    </>
  );
}