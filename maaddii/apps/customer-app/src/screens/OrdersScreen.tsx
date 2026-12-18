import { FlatList, View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { api } from '../lib/api';

export default function OrdersScreen({ navigation }: any) {
  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => api.get('/orders').then((r) => r.data),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 80 }} size="large" color="#E53E3E" />;

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>My Orders</Text>
      
      <FlatList
        data={data?.data ?? []}
        keyExtractor={(o: any) => String(o.id)}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>🍽</Text>
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptySubtitle}>Your past orders will appear here.</Text>
          </View>
        }
        renderItem={({ item }: any) => {
          const isDelivered = item.status === 'delivered' || item.status === 'completed';
          const isCancelled = item.status === 'cancelled';
          
          return (
            <Pressable
              style={styles.card}
              onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
            >
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.merchantName}>{item.merchant?.name}</Text>
                  <Text style={styles.dateText}>
                    {format(new Date(item.created_at), 'MMM d, yyyy · HH:mm')}
                  </Text>
                </View>
                <View style={[
                  styles.statusBadge, 
                  isCancelled ? styles.badgeCancelled : isDelivered ? styles.badgeDelivered : styles.badgeActive
                ]}>
                  <Text style={[
                    styles.statusText,
                    isCancelled ? styles.textCancelled : isDelivered ? styles.textDelivered : styles.textActive
                  ]}>
                    {item.status.replace(/_/g, ' ')}
                  </Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.itemsText}>{item.items?.length || 0} items</Text>
                <Text style={styles.totalText}>{Number(item.total).toFixed(0)} <Text style={{ fontSize: 12 }}>ETB</Text></Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 20, paddingTop: 60 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#1A202C', marginBottom: 24 },
  
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1A202C', marginBottom: 4 },
  emptySubtitle: { fontSize: 14, color: '#64748B' },

  card: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  merchantName: { fontSize: 18, fontWeight: '700', color: '#1A202C', marginBottom: 4 },
  dateText: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  badgeDelivered: { backgroundColor: '#ECFDF5' },
  textDelivered: { color: '#059669' },
  badgeCancelled: { backgroundColor: '#FEF2F2' },
  textCancelled: { color: '#DC2626' },
  badgeActive: { backgroundColor: '#EFF6FF' },
  textActive: { color: '#2563EB' },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderColor: '#F1F5F9', paddingTop: 16 },
  itemsText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  totalText: { fontSize: 20, fontWeight: '800', color: '#1A202C' },
});