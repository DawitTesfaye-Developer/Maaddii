import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<AppStackParamList, keyof AppStackParamList> & {
  route: { params: { orderId: string } };
};

export default function RateScreen({ route, navigation }: Props) {
  const { orderId } = route.params as { orderId: string };

  const { data: order } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api.get(`/orders/${orderId}`).then((r) => r.data.order),
  });

  const { data: existing } = useQuery({
    queryKey: ['order-ratings', orderId],
    queryFn: () => api.get(`/orders/${orderId}/my-ratings`).then((r) => r.data),
  });

  const [merchantStars, setMerchantStars] = useState(0);
  const [merchantComment, setMerchantComment] = useState('');
  const [riderStars, setRiderStars] = useState(0);
  const [riderComment, setRiderComment] = useState('');

  useEffect(() => {
    if (existing?.merchant) {
      setMerchantStars(existing.merchant.stars);
      setMerchantComment(existing.merchant.comment ?? '');
    }
    if (existing?.rider) {
      setRiderStars(existing.rider.stars);
      setRiderComment(existing.rider.comment ?? '');
    }
  }, [existing]);

  const submit = useMutation({
    mutationFn: () =>
      api.post(`/orders/${orderId}/rate`, {
        merchant: merchantStars > 0
          ? { stars: merchantStars, comment: merchantComment.trim() || null }
          : undefined,
        rider: riderStars > 0 && order?.rider_id
          ? { stars: riderStars, comment: riderComment.trim() || null }
          : undefined,
      }),
    onSuccess: () => {
      Alert.alert('Thank you!', 'Your feedback helps us improve.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    },
    onError: (e: any) => Alert.alert('Failed', e.response?.data?.message ?? 'Try again'),
  });

  if (!order) return <ActivityIndicator style={{ marginTop: 80 }} />;

  const hasRider = !!order.rider_id;
  const canSubmit = (merchantStars > 0 || riderStars > 0) && !submit.isPending;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>How was your order?</Text>
      <Text style={styles.subtitle}>#{order.order_number}</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{order.merchant?.name ?? 'Restaurant'}</Text>
        <Text style={styles.sectionHint}>Rate the food & service</Text>
        <StarPicker value={merchantStars} onChange={setMerchantStars} />
        <TextInput
          value={merchantComment}
          onChangeText={setMerchantComment}
          placeholder="Tell us more (optional)"
          multiline
          style={styles.input}
        />
      </View>

      {hasRider && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{order.rider?.user?.name ?? 'Delivery rider'}</Text>
          <Text style={styles.sectionHint}>Rate the delivery</Text>
          <StarPicker value={riderStars} onChange={setRiderStars} />
          <TextInput
            value={riderComment}
            onChangeText={setRiderComment}
            placeholder="Tell us more (optional)"
            multiline
            style={styles.input}
          />
        </View>
      )}

      <Pressable
        style={[styles.cta, !canSubmit && styles.disabled]}
        disabled={!canSubmit}
        onPress={() => submit.mutate()}
      >
        {submit.isPending
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.ctaText}>Submit feedback</Text>}
      </Pressable>
    </ScrollView>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} hitSlop={8}>
          <Text style={[styles.star, n <= value && styles.starActive]}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#fff', flexGrow: 1 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { color: '#6b7280', marginTop: 4, marginBottom: 24 },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 17, fontWeight: '600' },
  sectionHint: { color: '#6b7280', fontSize: 13, marginTop: 2, marginBottom: 10 },
  starRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  star: { fontSize: 40, color: '#d1d5db' },
  starActive: { color: '#f59e0b' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, padding: 12, fontSize: 14, height: 80, textAlignVertical: 'top' },
  cta: { backgroundColor: '#c8392b', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.4 },
});