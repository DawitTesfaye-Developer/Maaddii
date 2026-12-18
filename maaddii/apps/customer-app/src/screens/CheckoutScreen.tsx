import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ScrollView, ActivityIndicator, Platform } from 'react-native';
import MapView, { Marker, MapPressEvent } from 'react-native-maps';
import * as Location from 'expo-location';
import { useQuery } from '@tanstack/react-query';
import { useCart } from '../contexts/CartContext';
import { api } from '../lib/api';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<AppStackParamList, 'Checkout'>;

const PAYMENT_OPTIONS = [
  { key: 'cash',    label: 'Cash on Delivery', icon: '💵' },
  { key: 'chapa',   label: 'Card / Wallet',    icon: '💳' },
  { key: 'telebirr',label: 'Telebirr',         icon: '📱' },
];

export default function CheckoutScreen({ navigation, route }: Props) {
  const { merchant, lines, subtotal, clear } = useCart();

  const checkoutParams = route.params as
    | {
        appliedPromo?: { code: string; discount: number };
        pickedAddress?: {
          landmark: string;
          delivery_notes?: string | null;
          lat: number;
          lng: number;
        };
      }
    | undefined;

  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [payment, setPayment] = useState('cash');
  const [loading, setLoading] = useState(false);

  const appliedPromo = checkoutParams?.appliedPromo;
  const discountAmount = appliedPromo ? appliedPromo.discount : 0;
  const finalTotal = subtotal - discountAmount;

  const { data: addresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: () => api.get('/addresses').then((r) => r.data.data),
  });

  useEffect(() => {
    if (coords || !addresses?.length) return;
    const def = addresses.find((a: any) => a.is_default) ?? addresses[0];
    if (def) {
      setLandmark(def.landmark);
      setNotes(def.delivery_notes ?? '');
      setCoords({ latitude: def.lat, longitude: def.lng });
    }
  }, [addresses, coords]);

  useEffect(() => {
    const picked = checkoutParams?.pickedAddress;
    if (picked) {
      setLandmark(picked.landmark);
      setNotes(picked.delivery_notes ?? '');
      setCoords({ latitude: picked.lat, longitude: picked.lng });
    }
  }, [checkoutParams?.pickedAddress]);

  const useMyLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Permission required');
    const p = await Location.getCurrentPositionAsync({});
    setCoords({ latitude: p.coords.latitude, longitude: p.coords.longitude });
  };

  const placeOrder = async () => {
    if (!merchant) return;
    if (!coords) return Alert.alert('Pin your address');
    if (!landmark.trim()) return Alert.alert('Add a landmark');

    setLoading(true);
    try {
      const { data } = await api.post('/orders', {
        merchant_id: merchant.id,
        payment_method: payment,
        promo_code: appliedPromo?.code ?? null,
        address: {
          landmark: landmark.trim(),
          delivery_notes: notes.trim() || null,
          lat: coords.latitude,
          lng: coords.longitude,
        },
        items: lines.map((l) => ({ menu_item_id: l.item.id, quantity: l.quantity })),
      });

      clear();
      if (payment === 'cash') navigation.replace('Tracking', { orderId: data.order.id });
      else (navigation.replace as any)('Payment', { orderId: data.order.id });
    } catch (err: any) {
      Alert.alert('Could not place order', err.response?.data?.message ?? 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        
        {/* Map Section */}
        <View style={styles.mapContainer}>
          <MapView
            style={{ flex: 1 }}
            onPress={(e: MapPressEvent) => setCoords(e.nativeEvent.coordinate)}
            showsUserLocation
            region={coords ? { ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 } : undefined}
            initialRegion={!coords ? { latitude: 9.03, longitude: 38.74, latitudeDelta: 0.1, longitudeDelta: 0.1 } : undefined}
          >
            {coords && <Marker coordinate={coords} />}
          </MapView>
          <Pressable style={styles.locateBtn} onPress={useMyLocation}>
            <Text style={{ fontSize: 18 }}>📍</Text>
          </Pressable>
        </View>

        <View style={styles.formContainer}>
          {/* Address Header */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Delivery Details</Text>
            <Pressable onPress={() => (navigation.navigate as any)('AddressBook', { selectMode: true })}>
              <Text style={styles.changeText}>Change Address</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nearby Landmark *</Text>
              <TextInput value={landmark} onChangeText={setLandmark} placeholder="e.g. Bole Medhanialem Church" style={styles.input} />
            </View>
            <View style={[styles.inputGroup, { marginBottom: 0 }]}>
              <Text style={styles.label}>Delivery Notes</Text>
              <TextInput value={notes} onChangeText={setNotes} placeholder="Building, floor, gate color…" multiline style={[styles.input, { height: 70, textAlignVertical: 'top' }]} />
            </View>
          </View>

          {/* Payment Methods */}
          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Payment Method</Text>
          <View style={styles.paymentGrid}>
            {PAYMENT_OPTIONS.map((o) => (
              <Pressable
                key={o.key}
                style={[styles.payOption, payment === o.key && styles.payOptionActive]}
                onPress={() => setPayment(o.key)}
              >
                <Text style={{ fontSize: 24, marginBottom: 8 }}>{o.icon}</Text>
                <Text style={[styles.payText, payment === o.key && styles.payTextActive]}>{o.label}</Text>
                {payment === o.key && <View style={styles.checkMark}><Text style={{ color: '#FFF', fontSize: 10, fontWeight: 'bold' }}>✓</Text></View>}
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600' }}>Total to pay</Text>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1A202C' }}>
            {(finalTotal + 35).toFixed(0)} <Text style={{ fontSize: 16 }}>ETB</Text>
          </Text>
        </View>
        <Pressable style={styles.placeOrderBtn} onPress={placeOrder} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.placeOrderText}>Place Order</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: { height: 220, width: '100%', backgroundColor: '#E2E8F0' },
  locateBtn: { position: 'absolute', bottom: 16, right: 16, backgroundColor: '#FFF', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 },
  
  formContainer: { padding: 20, marginTop: -24, backgroundColor: '#F8FAFC', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1A202C' },
  changeText: { color: '#E53E3E', fontWeight: '600', fontSize: 14 },
  
  card: { backgroundColor: '#FFF', borderRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', marginBottom: 6 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14, fontSize: 15, color: '#1A202C' },

  paymentGrid: { flexDirection: 'row', gap: 12, marginTop: 12 },
  payOption: { flex: 1, backgroundColor: '#FFF', borderWidth: 2, borderColor: 'transparent', borderRadius: 16, padding: 16, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
  payOptionActive: { borderColor: '#E53E3E', backgroundColor: '#FFF5F5' },
  payText: { fontSize: 13, fontWeight: '600', color: '#64748B', textAlign: 'center' },
  payTextActive: { color: '#E53E3E', fontWeight: '700' },
  checkMark: { position: 'absolute', top: 8, right: 8, backgroundColor: '#E53E3E', width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },

  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', padding: 20, paddingBottom: Platform.OS === 'ios' ? 36 : 20, borderTopWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 20 },
  placeOrderBtn: { backgroundColor: '#E53E3E', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 16, shadowColor: '#E53E3E', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  placeOrderText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});