import { View, FlatList, Text, ActivityIndicator, RefreshControl, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Store, Clock, Package } from 'lucide-react-native';
import { api } from '../lib/api';
import { ScreenHeader } from '../components/ScreenHeader';
import { Badge, orderStatusTone } from '../components/Badge';
import { Empty } from '../components/Empty';

export default function HistoryScreen() {
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['rider-history'],
    queryFn: () => api.get('/rider/orders/history').then((r) => r.data),
  });

  const orders = data?.data ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <ScreenHeader title="History" subtitle="Your completed deliveries" />

      {isLoading ? (
        <ActivityIndicator size="large" color="#E53E3E" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o: any) => String(o.id)}
          contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor="#E53E3E" />}
          ListEmptyComponent={
            <Empty
              icon={Package}
              title="No deliveries yet"
              description="Your completed deliveries will appear here."
            />
          }
          renderItem={({ item }: any) => {
            const isCancelled = item.status === 'cancelled';
            return (
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: '#F1F5F9',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <Store size={16} color="#64748B" strokeWidth={1.75} />
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', flex: 1 }} numberOfLines={1}>
                      {item.merchant?.name ?? 'Merchant'}
                    </Text>
                  </View>
                  <Badge tone={orderStatusTone(item.status)}>{item.status}</Badge>
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <Text style={{ fontSize: 12, color: '#64748B', fontFamily: 'monospace' }}>
                    #{item.order_number}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} color="#94A3B8" strokeWidth={1.75} />
                    <Text style={{ fontSize: 12, color: '#94A3B8' }}>
                      {item.delivered_at
                        ? format(new Date(item.delivered_at), 'MMM d, HH:mm')
                        : format(new Date(item.created_at), 'MMM d, HH:mm')}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 12,
                    borderTopWidth: 1,
                    borderTopColor: '#F8FAFC',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    You earned
                  </Text>
                  <Text
                    style={{
                      fontSize: 17,
                      fontWeight: '800',
                      color: isCancelled ? '#94A3B8' : '#059669',
                    }}
                  >
                    {Number(item.delivery_fee).toFixed(0)} ETB
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}