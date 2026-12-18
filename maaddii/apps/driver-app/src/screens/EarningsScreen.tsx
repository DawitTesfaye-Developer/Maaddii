import { useState } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, RefreshControl, Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Wallet, Package } from 'lucide-react-native';
import { api } from '../lib/api';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatCard } from '../components/StatCard';
import { Empty } from '../components/Empty';

const RANGES = [
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
];

export default function EarningsScreen() {
  const [range, setRange] = useState('7d');

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['earnings', range],
    queryFn: () => api.get(`/rider/me/earnings?range=${range}`).then((r) => r.data),
    refetchInterval: 60_000,
  });

  const daily = data?.daily ?? [];
  const maxEarning = Math.max(1, ...daily.map((d: any) => Number(d.earnings)));

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <ScreenHeader title="Earnings" subtitle="Your delivery income" />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor="#E53E3E" />}
      >
        {/* Range selector */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
          {RANGES.map((r) => (
            <Pressable
              key={r.key}
              onPress={() => setRange(r.key)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor: range === r.key ? '#E53E3E' : '#FFFFFF',
                borderWidth: 1,
                borderColor: range === r.key ? '#E53E3E' : '#E2E8F0',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: range === r.key ? '#FFFFFF' : '#475569',
                }}
              >
                {r.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {isLoading ? (
          <ActivityIndicator size="large" color="#E53E3E" style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* Stats */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
              <StatCard
                icon={Wallet}
                label="Total earned"
                value={data?.totals?.earnings?.toFixed(0) ?? '0'}
                unit="ETB"
                tone="success"
              />
              <StatCard
                icon={Package}
                label="Deliveries"
                value={data?.totals?.deliveries ?? 0}
              />
            </View>

            {/* Daily breakdown */}
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: '#F1F5F9',
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A', marginBottom: 16 }}>
                Daily breakdown
              </Text>

              {daily.length === 0 ? (
                <Empty
                  icon={Wallet}
                  title="No deliveries yet"
                  description="Complete deliveries to see earnings."
                />
              ) : (
                daily.map((d: any, i: number) => (
                  <View
                    key={d.day}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingVertical: 12,
                      borderBottomWidth: i !== daily.length - 1 ? 1 : 0,
                      borderBottomColor: '#F8FAFC',
                    }}
                  >
                    <View>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#0F172A' }}>
                        {format(new Date(d.day), 'EEE, MMM d')}
                      </Text>
                      <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                        {d.deliveries} {d.deliveries === 1 ? 'delivery' : 'deliveries'}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: '#059669' }}>
                        {Number(d.earnings).toFixed(0)} ETB
                      </Text>
                      <View
                        style={{
                          width: 90,
                          height: 4,
                          backgroundColor: '#F1F5F9',
                          borderRadius: 2,
                          overflow: 'hidden',
                          marginTop: 6,
                        }}
                      >
                        <View
                          style={{
                            height: '100%',
                            width: `${Math.min(100, (Number(d.earnings) / maxEarning) * 100)}%`,
                            backgroundColor: '#10B981',
                          }}
                        />
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}