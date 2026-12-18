import { useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useCart } from '../contexts/CartContext';
import { api } from '../lib/api';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<AppStackParamList, 'Cart'>;

export default function CartScreen({ navigation }: Props) {
  const { merchant, lines, increment, decrement, subtotal, itemCount } = useCart();
  
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<any>(null);

  const validatePromo = useMutation({
    mutationFn: () => api.post('/promotions/validate', { code: promoCode, subtotal }).then((r) => r.data),
    onSuccess: (data) => {
      if (data.valid) {
        setAppliedPromo(data.promotion);
        Alert.alert('Promo applied!', `You saved ${data.promotion.discount.toFixed(0)} ETB.`);
      }
    },
    onError: (e: any) => {
      Alert.alert('Invalid code', e.response?.data?.message ?? 'Could not apply code.');
      setAppliedPromo(null);
    },
  });

  const removePromo = () => {
    setAppliedPromo(null);
    setPromoCode('');
  };

  if (!merchant || lines.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>Your cart is empty</Text>
        <Pressable style={styles.btn} onPress={() => navigation.goBack()}>
          <Text style={styles.btnText}>Browse restaurants</Text>
        </Pressable>
      </View>
    );
  }

  const discountAmount = appliedPromo ? appliedPromo.discount : 0;
  const finalTotal = subtotal - discountAmount;
  const meetsMin = finalTotal >= Number(merchant.min_order_amount);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={lines}
        keyExtractor={(l) => String(l.item.id)}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.item.name}</Text>
              <Text style={styles.price}>{item.item.price.toFixed(0)} ETB × {item.quantity}</Text>
            </View>
            <View style={styles.controls}>
              <Pressable style={styles.qty} onPress={() => decrement(item.item.id)}>
                <Text style={styles.qtyText}>−</Text>
              </Pressable>
              <Text style={styles.qtyVal}>{item.quantity}</Text>
              <Pressable style={styles.qty} onPress={() => increment(item.item.id)}>
                <Text style={styles.qtyText}>+</Text>
              </Pressable>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        {/* Promo Code Input */}
        <View style={styles.promoRow}>
          <TextInput
            style={styles.promoInput}
            placeholder="Promo code"
            value={promoCode}
            onChangeText={setPromoCode}
            autoCapitalize="characters"
            editable={!appliedPromo}
          />
          {appliedPromo ? (
            <Pressable style={styles.removePromoBtn} onPress={removePromo}>
              <Text style={styles.removePromoText}>Remove</Text>
            </Pressable>
          ) : (
            <Pressable 
              style={styles.applyPromoBtn} 
              onPress={() => validatePromo.mutate()}
              disabled={validatePromo.isPending || !promoCode.trim()}
            >
              {validatePromo.isPending ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.applyPromoText}>Apply</Text>}
            </Pressable>
          )}
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.summaryVal}>{subtotal.toFixed(0)} ETB</Text>
        </View>
        {appliedPromo && (
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: '#059669' }]}>Discount ({appliedPromo.code})</Text>
            <Text style={[styles.summaryVal, { color: '#059669' }]}>-{discountAmount.toFixed(0)} ETB</Text>
          </View>
        )}
        
        {!meetsMin && (
          <Text style={styles.minWarn}>Minimum order is {Number(merchant.min_order_amount).toFixed(0)} ETB</Text>
        )}

        <Pressable
          style={[styles.checkout, !meetsMin && styles.disabled]}
          disabled={!meetsMin}
          onPress={() => navigation.navigate('Checkout')}
        >
          <Text style={styles.checkoutText}>Checkout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyText: { fontSize: 16, color: '#6b7280', marginBottom: 16 },
  btn: { backgroundColor: '#c8392b', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  btnText: { color: '#fff', fontWeight: '700' },
  row: { flexDirection: 'row', padding: 12, backgroundColor: '#fff', borderRadius: 12, marginBottom: 10, alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '600' },
  price: { color: '#6b7280', marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qty: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontSize: 18, fontWeight: '600' },
  qtyVal: { minWidth: 24, textAlign: 'center', fontWeight: '600' },
  footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  
  promoRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  promoInput: { flex: 1, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 12, height: 40 },
  applyPromoBtn: { backgroundColor: '#111', paddingHorizontal: 16, justifyContent: 'center', borderRadius: 8 },
  applyPromoText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  removePromoBtn: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fca5a5', paddingHorizontal: 16, justifyContent: 'center', borderRadius: 8 },
  removePromoText: { color: '#dc2626', fontWeight: '600', fontSize: 13 },

  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { color: '#6b7280' },
  summaryVal: { fontSize: 16, fontWeight: '700' },
  minWarn: { color: '#dc2626', marginBottom: 8, fontSize: 13, textAlign: 'center' },
  checkout: { backgroundColor: '#c8392b', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  checkoutText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.5 },
});