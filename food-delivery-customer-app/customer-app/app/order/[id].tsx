import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useCancelOrder, useOrder } from '../../src/hooks/queries';
import { usePaySheet } from '../../src/hooks/usePaySheet';
import { getEcho } from '../../src/lib/echo';
import { money } from '../../src/lib/format';
import { STATUS_LABEL, TIMELINE, isActive } from '../../src/lib/status';
import { useAuth } from '../../src/store/auth';
import { colors, spacing } from '../../src/theme';

export default function OrderScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const token = useAuth((s) => s.token);
  const qc = useQueryClient();
  const { data: order, isLoading, refetch } = useOrder(id);
  const cancel = useCancelOrder(id);
  const { payOrder } = usePaySheet();
  const [live, setLive] = useState<{ lat: number; lng: number } | null>(null);
  const mapRef = useRef<MapView>(null);

  // realtime: status, driver assignment and driver location
  useEffect(() => {
    if (!token) return;
    const channel = getEcho(token).private(`order.${id}`);
    const refresh = () => { refetch(); qc.invalidateQueries({ queryKey: ['orders'] }); };

    channel
      .listen('.order.status', refresh)
      .listen('.order.driver', refresh)
      .listen('.driver.location', (e: { lat: number; lng: number }) => setLive({ lat: e.lat, lng: e.lng }));

    return () => { getEcho(token).leave(`order.${id}`); };
  }, [id, token]);

  if (isLoading || !order) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;

  const driverPos = live ?? (order.driver?.lat != null ? { lat: order.driver.lat!, lng: order.driver.lng! } : null);
  const dest = order.address, rest = order.restaurant;
  const reached = new Set(order.history?.map((h) => h.status));
  const failed = order.status === 'rejected' || order.status === 'cancelled';

  const confirmCancel = () =>
    Alert.alert('Cancel this order?', undefined, [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => cancel.mutate(undefined, { onError: (e) => Alert.alert('Cannot cancel', e.message) }) },
    ]);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }} style={{ backgroundColor: colors.bg }}>
      {dest && rest?.lat != null && isActive(order.status) && (
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude: (dest.lat + rest.lat) / 2, longitude: (dest.lng + (rest.lng ?? dest.lng)) / 2,
            latitudeDelta: Math.max(Math.abs(dest.lat - rest.lat) * 2.2, 0.01),
            longitudeDelta: Math.max(Math.abs(dest.lng - (rest.lng ?? dest.lng)) * 2.2, 0.01),
          }}
        >
          <Marker coordinate={{ latitude: rest.lat, longitude: rest.lng! }} title={rest.name} pinColor="orange" />
          <Marker coordinate={{ latitude: dest.lat, longitude: dest.lng }} title="You" pinColor="green" />
          {driverPos && <Marker coordinate={{ latitude: driverPos.lat, longitude: driverPos.lng }} title={order.driver?.name ?? 'Driver'}><Text style={{ fontSize: 28 }}>🛵</Text></Marker>}
        </MapView>
      )}

      <View style={{ padding: spacing.md, gap: spacing.md }}>
        <Text style={styles.title}>{STATUS_LABEL[order.status]}</Text>
        <Text style={styles.muted}>#{order.code} · {order.restaurant?.name}</Text>

        {!failed && (
          <View style={{ gap: 14 }}>
            {TIMELINE.map((s) => {
              const done = reached.has(s.key);
              return (
                <View key={s.key} style={styles.step}>
                  <View style={[styles.dot, done && { backgroundColor: colors.success }]} />
                  <Text style={[styles.stepText, !done && { color: colors.muted }]}>{s.label}</Text>
                </View>
              );
            })}
          </View>
        )}

        {order.driver && (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{order.driver.name}</Text>
              <Text style={styles.muted}>Your driver · {order.driver.vehicle}</Text>
            </View>
            <Pressable onPress={() => Linking.openURL(`tel:${order.driver!.phone}`)}><Text style={styles.call}>📞 Call</Text></Pressable>
          </View>
        )}
        {order.has_driver === false && order.status !== 'placed' && isActive(order.status) && (
          <Text style={styles.muted}>Finding a driver near the restaurant…</Text>
        )}

        <View style={styles.card}>
          <View style={{ flex: 1, gap: 6 }}>
            {order.items?.map((i, idx) => (
              <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.name}>{i.quantity}× {i.name}</Text>
                <Text style={styles.name}>{money(i.unit_price * i.quantity)}</Text>
              </View>
            ))}
            <View style={styles.hr} />
            {order.discount > 0 && <Line label="Discount" value={`-${money(order.discount)}`} />}
            <Line label="Delivery" value={money(order.delivery_fee)} />
            {order.tip > 0 && <Line label="Tip" value={money(order.tip)} />}
            <Line label="Total" value={money(order.total)} bold />
            <Text style={styles.muted}>{order.payment_method === 'cash' ? 'Pay cash on delivery' : 'Card payment'}</Text>
          </View>
        </View>

        {order.payment_method === 'card' && order.payment_status === 'pending' && order.status === 'placed' && (
          <Pressable style={styles.payBtn} onPress={() => payOrder(order.id)}>
            <Text style={styles.payText}>Pay now · {money(order.total)}</Text>
          </Pressable>
        )}
        {order.payment_status === 'paid' && order.payment_method === 'card' && <Text style={styles.muted}>✓ Paid by card</Text>}
        {order.payment_status === 'refunded' && <Text style={styles.muted}>Your card payment was refunded</Text>}

        {order.status === 'placed' && (
          <Pressable onPress={confirmCancel} disabled={cancel.isPending}>
            <Text style={styles.cancel}>Cancel order</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const Line = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
    <Text style={[styles.name, bold && { fontWeight: '800' }]}>{label}</Text>
    <Text style={[styles.name, bold && { fontWeight: '800' }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  map: { height: 260 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  muted: { color: colors.muted, fontSize: 13 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.border },
  stepText: { fontSize: 15, fontWeight: '600', color: colors.text },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 14, padding: spacing.md },
  call: { color: colors.primary, fontWeight: '700' },
  hr: { height: 1, backgroundColor: colors.border, marginVertical: 4 },
  cancel: { color: colors.danger, fontWeight: '700', textAlign: 'center' },
  payBtn: { backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  payText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
