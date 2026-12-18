import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable, Linking } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { api } from '../lib/api';
import { createEcho } from '../lib/echo';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<AppStackParamList, 'Tracking'>;

const STATUS_STEPS = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'rider_assigned', 'picked_up', 'delivered'];

export default function TrackingScreen({ route, navigation }: Props) {
  const { orderId } = route.params;
  const qc = useQueryClient();

  const [riderCoords, setRiderCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const mapRef = useRef<MapView>(null);

  // Fetch order + initial rider coords
  const { data, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api.get<{ order: any; rider_coords: any }>(`/orders/${orderId}`).then((r) => r.data),
    refetchInterval: 30_000,
  });

  // Load initial rider coords
  useEffect(() => {
    if (data?.rider_coords) {
      setRiderCoords({ latitude: data.rider_coords.lat, longitude: data.rider_coords.lng });
    }
  }, [data?.rider_coords]);

  // Listen to Reverb
  useEffect(() => {
    let echoInstance: any;
    (async () => {
      const e = await createEcho();
      echoInstance = e;
      
      e.private(`order.${orderId}`)
        .listen('.OrderStatusChanged', () => {
          qc.invalidateQueries({ queryKey: ['order', orderId] });
        })
        .listen('.RiderLocationUpdated', (payload: { lat: number; lng: number }) => {
          setRiderCoords({ latitude: payload.lat, longitude: payload.lng });
        });
    })();

    return () => {
      if (echoInstance) echoInstance.leave(`order.${orderId}`);
    };
  }, [orderId, qc]);

  // Auto-follow rider on map (only when picked up)
  useEffect(() => {
    if (riderCoords && data?.order?.status === 'picked_up' && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: riderCoords.latitude,
        longitude: riderCoords.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }, 800);
    }
  }, [riderCoords, data?.order?.status]);

  if (isLoading || !data) return <ActivityIndicator style={{ marginTop: 80 }} />;

  const order = data.order;
  const dest = order.delivery_address_snapshot;
  const currentStep = STATUS_STEPS.indexOf(order.status);
  const rider = order.rider?.user;
  const merchantName = order.merchant?.name;

  const destCoords = dest?.lat != null ? { latitude: dest.lat, longitude: dest.lng } : null;
  
  const region = destCoords ? {
    ...destCoords,
    latitudeDelta: 0.03,
    longitudeDelta: 0.03,
  } : {
    latitude: 9.03,
    longitude: 38.74,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  };

    return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      {/* Full Screen Map */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        showsUserLocation
      >
        {destCoords && <Marker coordinate={destCoords} title="Delivery address"><Text style={{ fontSize: 30 }}>📍</Text></Marker>}
        {riderCoords && (
          <>
            <Marker coordinate={riderCoords} title="Rider"><Text style={{ fontSize: 30 }}>🛵</Text></Marker>
            {destCoords && <Polyline coordinates={[riderCoords, destCoords]} strokeColor="#E53E3E" strokeWidth={4} lineDashPattern={[8, 6]} />}
          </>
        )}
      </MapView>

      {/* Back Button */}
      <Pressable style={styles.backBtn} onPress={() => navigation.navigate('Tabs')}>
        <Text style={{ fontSize: 18 }}>←</Text>
      </Pressable>

      {/* Floating Bottom Sheet */}
      <View style={styles.sheet}>
        <View style={styles.dragHandle} />
        
        <View style={styles.headerRow}>
          <Text style={styles.orderNum}>Order #{order.order_number}</Text>
          <Text style={styles.total}>{Number(order.total).toFixed(0)} ETB</Text>
        </View>

        {/* Animated Timeline */}
        <View style={styles.timelineCard}>
          {STATUS_STEPS.map((step, i) => {
            const isActive = i === currentStep;
            const isCompleted = i < currentStep;
            return (
              <View key={step} style={styles.stepRow}>
                <View style={[styles.dot, isCompleted && styles.dotCompleted, isActive && styles.dotActive]} />
                {i !== STATUS_STEPS.length - 1 && <View style={[styles.line, isCompleted && styles.lineCompleted]} />}
                <Text style={[styles.stepLabel, (isActive || isCompleted) && styles.stepLabelActive]}>
                  {labelFor(step)}
                </Text>
              </View>
            );
          })}
        </View>

        {rider && (
          <View style={styles.riderCard}>
            <View style={styles.avatar}><Text style={{ fontSize: 24 }}>🛵</Text></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.riderName}>{rider.name}</Text>
              <Text style={styles.riderPhone}>{rider.phone}</Text>
            </View>
            <Pressable style={styles.callBtn} onPress={() => Linking.openURL(`tel:${rider.phone}`)}>
              <Text style={{ fontSize: 20 }}>📞</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

function labelFor(step: string) {
  return {
    pending: 'Waiting for restaurant',
    confirmed: 'Restaurant confirmed',
    preparing: 'Preparing your food',
    ready_for_pickup: 'Ready — waiting for rider',
    rider_assigned: 'Rider is on the way',
    picked_up: 'Food picked up',
    delivered: 'Delivered',
  }[step] ?? step;
}

const styles = StyleSheet.create({
  backBtn: { position: 'absolute', top: 60, left: 20, backgroundColor: '#FFF', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 },
  
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dragHandle: { width: 40, height: 5, backgroundColor: '#E2E8F0', borderRadius: 3, alignSelf: 'center', marginBottom: 20 },
  
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  orderNum: { fontSize: 18, fontWeight: '800', color: '#1A202C' },
  total: { fontSize: 18, fontWeight: '800', color: '#E53E3E' },
  
  timelineCard: { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 16, marginBottom: 20 },
  stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, position: 'relative' },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#E2E8F0', marginRight: 12, zIndex: 2 },
  dotCompleted: { backgroundColor: '#10B981' },
  dotActive: { backgroundColor: '#E53E3E', transform: [{ scale: 1.2 }] },
  line: { position: 'absolute', left: 5, top: 12, width: 2, height: 24, backgroundColor: '#E2E8F0', zIndex: 1 },
  lineCompleted: { backgroundColor: '#10B981' },
  stepLabel: { fontSize: 14, color: '#94A3B8', fontWeight: '500' },
  stepLabelActive: { color: '#1A202C', fontWeight: '700' },

  riderCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', padding: 16, borderRadius: 16 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  riderName: { fontSize: 16, fontWeight: '700', color: '#1A202C' },
  riderPhone: { fontSize: 13, color: '#64748B', marginTop: 2 },
  callBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#E53E3E', alignItems: 'center', justifyContent: 'center' },
});