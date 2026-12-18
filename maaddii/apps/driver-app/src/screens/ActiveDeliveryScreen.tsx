import { View, Text, ScrollView, Pressable, Linking, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import MapView, { Marker } from 'react-native-maps';
import { Store, MapPin, Phone, Package, Check, X } from 'lucide-react-native';
import { api } from '../lib/api';
import { Button } from '../components/Button';
import { Empty } from '../components/Empty';
import type { ActiveOrder } from '../lib/types';

export default function ActiveDeliveryScreen({ navigation }: any) {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery<{ order: ActiveOrder | null }>({
    queryKey: ['active-order'],
    queryFn: () => api.get('/rider/orders/active').then((r) => r.data),
    refetchInterval: 20_000,
  });

  const pickedUp = useMutation({
    mutationFn: (id: number) => api.post(`/rider/orders/${id}/picked-up`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['active-order'] }),
    onError: (e: any) => Alert.alert('Failed', e.response?.data?.message ?? 'Try again'),
  });

  const delivered = useMutation({
    mutationFn: (id: number) => api.post(`/rider/orders/${id}/delivered`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['active-order'] });
      qc.invalidateQueries({ queryKey: ['earnings-today'] });
      navigation.goBack();
    },
    onError: (e: any) => Alert.alert('Failed', e.response?.data?.message ?? 'Try again'),
  });

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC' }}>
        <ActivityIndicator size="large" color="#E53E3E" />
      </View>
    );
  }

  const order = data?.order;
  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <Empty
          icon={Package}
          title="No active delivery"
          description="New orders will appear here when assigned."
        />
      </View>
    );
  }

  const isPickedUp = order.status === 'picked_up';
  const dest = order.delivery_address_snapshot;

  const region = isPickedUp
    ? { latitude: dest.lat, longitude: dest.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }
    : { latitude: 9.03, longitude: 38.74, latitudeDelta: 0.08, longitudeDelta: 0.08 };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      {/* Map */}
      <View style={{ height: 260 }}>
        <MapView style={{ flex: 1 }} region={region}>
          {isPickedUp && dest.lat && (
            <Marker coordinate={{ latitude: dest.lat, longitude: dest.lng }} title="Customer">
              <View style={styles.pin}>
                <MapPin size={20} color="#FFFFFF" strokeWidth={2} fill="#E53E3E" />
              </View>
            </Marker>
          )}
        </MapView>

        {/* Status pill */}
        <View style={styles.statusPill}>
          <View style={[styles.statusDot, { backgroundColor: isPickedUp ? '#10B981' : '#F59E0B' }]} />
          <Text style={styles.statusText}>
            {isPickedUp ? 'En route to customer' : 'Head to pickup'}
          </Text>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1, marginTop: -20 }}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <View style={styles.sheet}>
          {/* Order number */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 }}>
              #{order.order_number}
            </Text>
            <View style={styles.earningBadge}>
              <Text style={styles.earningLabel}>You earn</Text>
              <Text style={styles.earningValue}>{Number(order.delivery_fee).toFixed(0)} ETB</Text>
            </View>
          </View>

          {/* Pickup */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIcon, { backgroundColor: '#EFF6FF' }]}>
                <Store size={16} color="#3B82F6" strokeWidth={1.75} />
              </View>
              <Text style={styles.sectionLabel}>PICKUP</Text>
            </View>
            <Text style={styles.sectionValue}>{order.merchant.name}</Text>
            <Pressable
              style={styles.phoneRow}
              onPress={() => Linking.openURL(`tel:${order.merchant.phone}`)}
            >
              <Phone size={14} color="#64748B" strokeWidth={1.75} />
              <Text style={styles.phoneText}>{order.merchant.phone}</Text>
            </Pressable>
          </View>

          {/* Divider */}
          <View style={{ height: 1, backgroundColor: '#F1F5F9', marginVertical: 16 }} />

          {/* Dropoff */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIcon, { backgroundColor: '#FEF2F2' }]}>
                <MapPin size={16} color="#E53E3E" strokeWidth={1.75} />
              </View>
              <Text style={styles.sectionLabel}>DROP-OFF</Text>
            </View>
            <Text style={styles.sectionValue}>{dest.landmark}</Text>
            {dest.delivery_notes && (
              <Text style={styles.notes}>{dest.delivery_notes}</Text>
            )}
            <Pressable
              style={styles.phoneRow}
              onPress={() => Linking.openURL(`tel:${order.customer.phone}`)}
            >
              <Phone size={14} color="#64748B" strokeWidth={1.75} />
              <Text style={styles.phoneText}>
                {order.customer.name} · {order.customer.phone}
              </Text>
            </Pressable>
          </View>

          {/* Items */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>ITEMS</Text>
            <View style={{ marginTop: 8, gap: 4 }}>
              {order.items.map((it, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#E53E3E', minWidth: 24 }}>
                    {it.quantity}×
                  </Text>
                  <Text style={{ fontSize: 14, color: '#0F172A', flex: 1 }}>
                    {it.name_snapshot}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Action button */}
      <View style={styles.actionBar}>
        {!isPickedUp && (
          <Button
            variant="primary"
            icon={Check}
            label="Confirm pickup from merchant"
            onPress={() => pickedUp.mutate(order.id)}
            loading={pickedUp.isPending}
            fullWidth
          />
        )}
        {isPickedUp && (
          <Button
            variant="success"
            icon={Check}
            label="Confirm delivery to customer"
            onPress={() => delivered.mutate(order.id)}
            loading={delivered.isPending}
            fullWidth
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pin: {
    backgroundColor: '#E53E3E',
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: '#FFFFFF',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, elevation: 5,
  },
  statusPill: {
    position: 'absolute', top: 16, left: 20,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    shadowColor: '#0F172A', shadowOpacity: 0.1, shadowRadius: 8, elevation: 4,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  sheet: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingTop: 24, flex: 1,
  },
  earningBadge: {
    backgroundColor: '#ECFDF5', paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 10, alignItems: 'flex-end',
  },
  earningLabel: { fontSize: 10, fontWeight: '700', color: '#059669', textTransform: 'uppercase', letterSpacing: 0.5 },
  earningValue: { fontSize: 16, fontWeight: '800', color: '#059669', marginTop: 1 },
  section: { marginBottom: 4 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  sectionIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.8 },
  sectionValue: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  notes: { fontSize: 13, color: '#64748B', marginTop: 4, fontStyle: 'italic' },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  phoneText: { fontSize: 13, fontWeight: '600', color: '#3B82F6' },
  actionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: 16, paddingBottom: 32, backgroundColor: '#FFFFFF',
    borderTopWidth: 1, borderTopColor: '#F1F5F9',
  },
});