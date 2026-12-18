import { useEffect, useState } from 'react';
import { View, Text, FlatList, Image, Pressable, TextInput, StyleSheet, ActivityIndicator, RefreshControl, ScrollView } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { api } from '../lib/api';
import type { Merchant } from '../lib/types';
import { User as UserIcon, Search } from 'lucide-react-native';

export default function HomeScreen({ navigation }: any) {
  const [search, setSearch] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const p = await Location.getCurrentPositionAsync({});
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
      }
    })();
  }, []);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['merchants', coords, search],
    queryFn: () =>
      api.get<{ data: Merchant[] }>('/merchants', {
        params: { ...(coords ?? {}), search: search || undefined },
      }).then((r) => r.data.data),
  });

  return (
    <View style={styles.container}>
      {/* Modern Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Deliver to</Text>
          <Pressable style={styles.locationBtn}>
            <Text style={styles.locationText}>📍 Current Location</Text>
            <Text style={styles.chevron}>▼</Text>
          </Pressable>
        </View>
        <View style={styles.avatar}>
          <UserIcon size={20} color="#1A202C" />
        </View>
      </View>

      {/* Floating Search Bar */}
      <View style={styles.searchContainer}>
        <Search size={18} color="#94A3B8" />
        <TextInput
          placeholder="Craving something specific?"
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
          placeholderTextColor="#9CA3AF"
        />
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color="#E53E3E" />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(m) => String(m.id)}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor="#E53E3E" />}
          contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 20 }}
          ListHeaderComponent={<Text style={styles.sectionTitle}>Popular near you</Text>}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => navigation.navigate('Merchant', { merchantId: item.id })}
            >
              <Image
                source={{ uri: item.cover_image_url ?? 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=800&auto=format&fit=crop' }}
                style={styles.cover}
              />
              {!item.is_open && (
                <View style={styles.closedOverlay}>
                  <Text style={styles.closedText}>CLOSED</Text>
                </View>
              )}
              <View style={styles.cardContent}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                  <View style={styles.ratingBadge}>
                    <Text style={styles.ratingText}>⭐ {item.rating_avg?.toFixed(1) || '4.8'}</Text>
                  </View>
                </View>
                <Text style={styles.meta}>
                  ~{item.avg_prep_minutes} min · {item.distance_km ? `${item.distance_km.toFixed(1)} km` : 'Nearby'}
                </Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No restaurants found nearby.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
  greeting: { fontSize: 12, fontWeight: '700', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 1 },
  locationBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  locationText: { fontSize: 16, fontWeight: '700', color: '#1A202C' },
  chevron: { fontSize: 10, marginLeft: 6, color: '#E53E3E' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },

  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', marginHorizontal: 20, paddingHorizontal: 16, height: 52, borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3, marginBottom: 24 },
  searchInput: { flex: 1, marginLeft: 12, fontSize: 15, color: '#1A202C' },

  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#1A202C', marginBottom: 16 },

  card: { backgroundColor: '#FFF', borderRadius: 20, marginBottom: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.06, shadowRadius: 15, elevation: 4 },
  cover: { width: '100%', height: 180, backgroundColor: '#E2E8F0' },
  closedOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center', height: 180 },
  closedText: { backgroundColor: '#1A202C', color: '#FFF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, fontWeight: '800', fontSize: 12, letterSpacing: 1 },
  cardContent: { padding: 16 },
  name: { fontSize: 18, fontWeight: '700', color: '#1A202C', flex: 1, marginRight: 10 },
  ratingBadge: { backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  ratingText: { color: '#166534', fontSize: 12, fontWeight: '700' },
  meta: { color: '#64748B', marginTop: 6, fontSize: 13, fontWeight: '500' },
  empty: { textAlign: 'center', color: '#94A3B8', marginTop: 40, fontSize: 15 },
});