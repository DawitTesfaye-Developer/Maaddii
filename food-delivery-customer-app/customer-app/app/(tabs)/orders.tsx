import { Link } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useOrders } from '../../src/hooks/queries';
import { money } from '../../src/lib/format';
import { STATUS_LABEL, isActive } from '../../src/lib/status';
import { colors, spacing } from '../../src/theme';

export default function Orders() {
  const { data, isLoading, refetch, isRefetching } = useOrders();

  if (isLoading) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: spacing.md, paddingTop: 56, gap: spacing.md }}
      data={data?.data ?? []}
      keyExtractor={(o) => String(o.id)}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      ListHeaderComponent={<Text style={styles.title}>Your orders</Text>}
      ListEmptyComponent={<Text style={[styles.muted, { textAlign: 'center', marginTop: 40 }]}>No orders yet</Text>}
      renderItem={({ item: o }) => (
        <Link href={{ pathname: '/order/[id]', params: { id: o.id } }} asChild>
          <Pressable style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{o.restaurant?.name}</Text>
              <Text style={styles.muted}>#{o.code} · {new Date(o.placed_at).toLocaleString()}</Text>
              <Text style={styles.muted}>{money(o.total)}</Text>
            </View>
            <Text style={[styles.badge, { color: isActive(o.status) ? colors.primary : o.status === 'delivered' ? colors.success : colors.muted }]}>
              {STATUS_LABEL[o.status]}
            </Text>
          </Pressable>
        </Link>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800', marginBottom: spacing.sm },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 16, padding: spacing.md },
  name: { fontWeight: '700', fontSize: 16, color: colors.text },
  muted: { color: colors.muted, fontSize: 13, marginTop: 2 },
  badge: { fontWeight: '700', fontSize: 13 },
});
