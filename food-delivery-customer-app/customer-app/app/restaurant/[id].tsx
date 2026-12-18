import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { ItemModal } from '../../src/components/ItemModal';
import { useRestaurant } from '../../src/hooks/queries';
import { money } from '../../src/lib/format';
import { cartCount, cartSubtotal, useCart } from '../../src/store/cart';
import { colors, spacing } from '../../src/theme';
import type { Addon, MenuItem } from '../../src/types';

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: r, isLoading, error } = useRestaurant(Number(id));
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const cart = useCart();

  if (isLoading) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;
  if (error || !r) return <View style={styles.center}><Text>Could not load this restaurant.</Text></View>;

  const add = (item: MenuItem, addons: Addon[], qty: number) => {
    const doAdd = () => cart.add({ id: r.id, name: r.name }, item, addons, qty);
    if (cart.restaurantId && cart.restaurantId !== r.id && cart.lines.length) {
      Alert.alert('Start a new cart?', `Your cart has items from ${cart.restaurantName}. Adding this will clear it.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start new cart', style: 'destructive', onPress: doAdd },
      ]);
    } else doAdd();
  };

  const onItem = (item: MenuItem) =>
    item.addon_groups.length ? setSelected(item) : add(item, [], 1);

  const count = cart.restaurantId === r.id ? cartCount(cart.lines) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: r.name }} />
      <SectionList
        sections={(r.categories ?? []).filter((c) => c.items.length).map((c) => ({ title: c.name, data: c.items }))}
        keyExtractor={(i) => String(i.id)}
        stickySectionHeadersEnabled
        contentContainerStyle={{ paddingBottom: 120 }}
        ListHeaderComponent={
          <View style={{ padding: spacing.md }}>
            <Text style={styles.title}>{r.name}</Text>
            <Text style={styles.muted}>{r.cuisine ?? 'Restaurant'} · {r.address}</Text>
            {!r.is_open && <Text style={styles.closed}>Currently closed. You can browse the menu but not order.</Text>}
          </View>
        }
        renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.item} onPress={() => (r.is_open ? onItem(item) : null)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.name}</Text>
              {!!item.description && <Text style={styles.muted} numberOfLines={2}>{item.description}</Text>}
              <Text style={styles.price}>{money(item.price)}</Text>
            </View>
            {r.is_open && <Text style={styles.plus}>＋</Text>}
          </Pressable>
        )}
      />

      {count > 0 && (
        <Pressable style={styles.cartBar} onPress={() => router.push('/cart')}>
          <Text style={styles.cartText}>View cart · {count} item{count > 1 ? 's' : ''}</Text>
          <Text style={styles.cartText}>{money(cartSubtotal(cart.lines))}</Text>
        </Pressable>
      )}

      <ItemModal item={selected} onClose={() => setSelected(null)} onAdd={add} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  muted: { color: colors.muted, fontSize: 13, marginTop: 2 },
  closed: { color: colors.danger, marginTop: 8, fontWeight: '600' },
  section: { backgroundColor: colors.bg, fontSize: 18, fontWeight: '700', paddingHorizontal: spacing.md, paddingVertical: 10 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  itemName: { fontSize: 16, fontWeight: '600', color: colors.text },
  price: { marginTop: 4, fontWeight: '700', color: colors.text },
  plus: { fontSize: 26, color: colors.primary, paddingLeft: spacing.md },
  cartBar: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: 28, backgroundColor: colors.primary, borderRadius: 14, padding: 16, flexDirection: 'row', justifyContent: 'space-between' },
  cartText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
