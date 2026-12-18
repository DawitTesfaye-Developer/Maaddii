import * as Crypto from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AddressForm } from '../src/components/AddressForm';
import { CartPayload, useAddresses, usePlaceOrder, useQuote } from '../src/hooks/queries';
import { usePaySheet } from '../src/hooks/usePaySheet';
import { money } from '../src/lib/format';
import { cartSubtotal, lineUnit, useCart } from '../src/store/cart';
import { colors, spacing } from '../src/theme';
import type { Order } from '../src/types';

const TIPS = [0, 100, 200, 500];

export default function Cart() {
  const router = useRouter();
  const cart = useCart();
  const { data: addresses, isLoading: loadingAddr } = useAddresses();
  const [addressId, setAddressId] = useState<number | null>(null);
  const [tip, setTip] = useState(0);
  const [payment, setPayment] = useState<'cash' | 'card'>('cash');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState('');
  const [paying, setPaying] = useState(false);
  const { payOrder } = usePaySheet();
  const [adding, setAdding] = useState(false);
  const place = usePlaceOrder();
  const busy = place.isPending || paying;
  const idemKey = useRef(Crypto.randomUUID()); // one key per checkout attempt => no duplicate orders on retry

  const effectiveAddress = addressId ?? addresses?.[0]?.id ?? null;

  const payload: CartPayload | null = useMemo(
    () =>
      cart.restaurantId && effectiveAddress
        ? {
            restaurant_id: cart.restaurantId,
            address_id: effectiveAddress,
            tip,
            coupon_code: coupon || undefined,
            items: cart.lines.map((l) => ({ menu_item_id: l.item.id, quantity: l.quantity, addon_ids: l.addons.map((a) => a.id) })),
          }
        : null,
    [cart.restaurantId, cart.lines, effectiveAddress, tip, coupon],
  );
  const quote = useQuote(payload);

  if (!cart.lines.length) {
    return <View style={styles.center}><Text style={styles.muted}>Your cart is empty</Text></View>;
  }

  const submit = () => {
    if (!payload) return;
    place.mutate(
      { payload: { ...payload, payment_method: payment }, key: idemKey.current },
      {
        onSuccess: async (res) => {
          const order: Order = 'data' in res ? res.data : res;
          cart.clear();
          if (payment === 'card') {
            setPaying(true);
            await payOrder(order.id);          // if cancelled, the order screen offers "Pay now"
            setPaying(false);
          }
          router.replace({ pathname: '/order/[id]', params: { id: order.id } });
        },
        onError: (e) => Alert.alert('Could not place order', e.message),
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: 140 }}>
        <Text style={styles.h}>{cart.restaurantName}</Text>

        {cart.lines.map((l) => (
          <View key={l.key} style={styles.line}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{l.item.name}</Text>
              {l.addons.length > 0 && <Text style={styles.muted}>{l.addons.map((a) => a.name).join(', ')}</Text>}
              <Text style={styles.muted}>{money(lineUnit(l))}</Text>
            </View>
            <View style={styles.stepper}>
              <Pressable onPress={() => cart.setQuantity(l.key, l.quantity - 1)}><Text style={styles.step}>−</Text></Pressable>
              <Text style={styles.qty}>{l.quantity}</Text>
              <Pressable onPress={() => cart.setQuantity(l.key, l.quantity + 1)}><Text style={styles.step}>+</Text></Pressable>
            </View>
          </View>
        ))}

        <Text style={styles.h}>Deliver to</Text>
        {loadingAddr ? <ActivityIndicator color={colors.primary} /> : (
          <>
            {addresses?.map((a) => (
              <Pressable key={a.id} onPress={() => setAddressId(a.id)}
                style={[styles.option, effectiveAddress === a.id && styles.optionOn]}>
                <Text style={styles.name}>{a.label}</Text>
                <Text style={styles.muted}>{a.address}</Text>
              </Pressable>
            ))}
            {adding || !addresses?.length
              ? <AddressForm onSaved={(id) => { setAddressId(id); setAdding(false); }} />
              : <Pressable onPress={() => setAdding(true)}><Text style={styles.link}>+ Add a new address</Text></Pressable>}
          </>
        )}

        <Text style={styles.h}>Tip your driver</Text>
        <View style={styles.chips}>
          {TIPS.map((t) => (
            <Pressable key={t} onPress={() => setTip(t)} style={[styles.chip, tip === t && styles.chipOn]}>
              <Text style={[styles.chipText, tip === t && { color: '#fff' }]}>{t ? money(t) : 'None'}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.h}>Promo code</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <TextInput
            style={styles.promoInput}
            placeholder="Enter code"
            autoCapitalize="characters"
            autoCorrect={false}
            value={couponInput}
            onChangeText={setCouponInput}
          />
          <Pressable
            style={styles.promoBtn}
            onPress={() => { setCoupon(couponInput.trim().toUpperCase()); }}
          >
            <Text style={styles.btnText}>{coupon && coupon === couponInput.trim().toUpperCase() ? 'Applied' : 'Apply'}</Text>
          </Pressable>
        </View>

        <Text style={styles.h}>Payment</Text>
        <View style={styles.chips}>
          <Pressable onPress={() => setPayment('cash')} style={[styles.chip, payment === 'cash' && styles.chipOn]}>
            <Text style={[styles.chipText, payment === 'cash' && { color: '#fff' }]}>Cash on delivery</Text>
          </Pressable>
          <Pressable onPress={() => setPayment('card')} style={[styles.chip, payment === 'card' && styles.chipOn]}>
            <Text style={[styles.chipText, payment === 'card' && { color: '#fff' }]}>Card</Text>
          </Pressable>
        </View>

        <View style={styles.summary}>
          <Row label="Subtotal" value={money(quote.data?.subtotal ?? cartSubtotal(cart.lines))} />
          {!!quote.data?.discount && <Row label="Discount" value={`-${money(quote.data.discount)}`} />}
          <Row label="Delivery" value={quote.data ? money(quote.data.delivery_fee) : '—'} />
          {tip > 0 && <Row label="Tip" value={money(tip)} />}
          <Row label="Total" value={quote.data ? money(quote.data.total) : '—'} bold />
          {quote.error && <Text style={styles.error}>{quote.error.message}</Text>}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={[styles.btn, (!quote.data || busy) && { opacity: 0.5 }]}
          disabled={!quote.data || busy}
          onPress={submit}
        >
          {busy ? <ActivityIndicator color="#fff" /> : (
            <Text style={styles.btnText}>Place order{quote.data ? ` · ${money(quote.data.total)}` : ''}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
    <Text style={[styles.name, bold && { fontWeight: '800' }]}>{label}</Text>
    <Text style={[styles.name, bold && { fontWeight: '800' }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  h: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  muted: { color: colors.muted, fontSize: 13, marginTop: 2 },
  link: { color: colors.primary, fontWeight: '700' },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  step: { fontSize: 20, color: colors.primary, fontWeight: '700' },
  qty: { fontWeight: '700', minWidth: 18, textAlign: 'center' },
  option: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 12 },
  optionOn: { borderColor: colors.primary, backgroundColor: '#FFF4EC' },
  chips: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontWeight: '600', color: colors.text },
  summary: { backgroundColor: colors.surface, borderRadius: 14, padding: spacing.md, gap: 8 },
  error: { color: colors.danger, marginTop: 4 },
  promoInput: { flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, fontSize: 16 },
  promoBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.md, paddingBottom: 28, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  btn: { backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
