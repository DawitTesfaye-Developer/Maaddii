import * as Location from 'expo-location';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRestaurants } from '../../src/hooks/queries';
import { distance } from '../../src/lib/format';
import { colors, spacing } from '../../src/theme';

function useCoords() {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return setError('Allow location access to see restaurants near you.');
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
  };
  useEffect(() => { load().catch(() => setError('Could not get your location.')); }, []);

  return { coords, error, retry: load };
}

export default function Home() {
  const { coords, error, retry } = useCoords();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {                        // debounce typing
    const t = setTimeout(() => setQ(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const query = useRestaurants(coords, q);
  const items = query.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <View style={styles.container}>
      <TextInput style={styles.search} placeholder="Search restaurants or cuisines" value={search} onChangeText={setSearch} />

      {error ? (
        <View style={styles.center}>
          <Text style={styles.muted}>{error}</Text>
          <Pressable onPress={retry}><Text style={styles.link}>Try again</Text></Pressable>
        </View>
      ) : !coords || query.isLoading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(r) => String(r.id)}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} />}
          onEndReached={() => query.hasNextPage && query.fetchNextPage()}
          ListEmptyComponent={<Text style={[styles.muted, { textAlign: 'center', marginTop: 40 }]}>No restaurants found near you.</Text>}
          renderItem={({ item: r }) => (
            <Link href={{ pathname: '/restaurant/[id]', params: { id: r.id } }} asChild>
              <Pressable style={[styles.card, !r.is_open && { opacity: 0.55 }]}>
                <View style={styles.logo}><Text style={{ fontSize: 28 }}>🍴</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{r.name}</Text>
                  <Text style={styles.muted}>{r.cuisine ?? 'Restaurant'} · {distance(r.distance_m)}</Text>
                  <Text style={styles.muted}>
                    ⭐ {Number(r.rating_avg) > 0 ? Number(r.rating_avg).toFixed(1) : 'New'} · ~{r.avg_prep_minutes} min prep
                  </Text>
                </View>
                {!r.is_open && <Text style={styles.closed}>Closed</Text>}
              </Pressable>
            </Link>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.md, paddingTop: 56, backgroundColor: colors.bg, gap: spacing.md },
  search: { backgroundColor: colors.surface, borderRadius: 12, padding: 14, fontSize: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  card: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', backgroundColor: colors.surface, borderRadius: 16, padding: spacing.md },
  logo: { width: 60, height: 60, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 13, marginTop: 2 },
  closed: { color: colors.danger, fontWeight: '700', fontSize: 12 },
  link: { color: colors.primary, fontWeight: '700' },
});
